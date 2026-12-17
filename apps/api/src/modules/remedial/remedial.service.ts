import type {
  ConceptUnderstandingLevel,
  LearningTodoPriority,
  LearningTodoTask,
  PostLessonAssessmentRecord,
  PublicRemedialQuestion,
  RemedialQuestion,
  RemedialReassessmentComparison,
  RemedialTeachingStep,
  StudentAdaptiveProfile,
  SubmitRemedialReassessmentInput,
} from '@focusly/shared';
import crypto from 'node:crypto';
import { z } from 'zod';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import type { YouTubeAdapter } from '../../adapters/youtube.adapter.js';
import { HttpError } from '../auth/auth.service.js';
import type { PostLessonAssessmentRepository } from '../assessments/postLessonAssessment.repository.js';
import type { RemedialRepository } from './remedial.repository.js';
import { recommendVideosForWeakConcept } from './videoRecommender.js';
import { buildVisualSceneInstruction } from './visualSceneBuilder.js';

const gemmaTeachingSchema = z.object({
  explanation: z.string().min(10),
  realWorldAnalogy: z.string().min(5),
  practicalExample: z.string().min(5),
  checkQuestion: z.string().min(5),
});

const gemmaReassessmentSchema = z.object({
  questions: z
    .array(
      z.object({
        type: z.enum(['mcq', 'short_answer']),
        prompt: z.string().min(5),
        options: z.array(z.object({ id: stringOrEmpty(), text: z.string() })).optional(),
        correctOptionId: z.string().optional(),
        explanation: z.string().min(3),
      }),
    )
    .min(2),
});

function stringOrEmpty() {
  return z.string();
}

function buildTodoCopy(
  lessonTitle: string,
  topicName: string,
  level: ConceptUnderstandingLevel,
): {
  title: string;
  priority: LearningTodoPriority;
  approach: string;
  reason: string;
} {
  const shortSubject = lessonTitle.toLowerCase().includes('java') ? 'Java ' : '';
  if (level === 'Not Yet Understood') {
    return {
      title: `Understand ${topicName} from the fundamentals`,
      priority: 'high',
      approach: 'Start from basic building blocks using simple English and everyday analogies.',
      reason: `Assessment indicated "${topicName}" is Not Yet Understood.`,
    };
  }
  if (level === 'Poor Understanding') {
    return {
      title: `Learn ${topicName} using real-world examples`,
      priority: 'high',
      approach: 'Break into small steps with concrete real-world examples and guided checks.',
      reason: `Assessment indicated "${topicName}" has Poor Understanding.`,
    };
  }
  return {
    title: `Revise ${shortSubject}${topicName}`,
    priority: 'medium',
    approach: 'Targeted revision with practical code/scenario exercises.',
    reason: `Assessment indicated "${topicName}" Needs More Practice.`,
  };
}

export class RemedialService {
  constructor(
    private readonly repo: RemedialRepository,
    private readonly postLessonRepo: PostLessonAssessmentRepository,
    private readonly aiAdapter: AIProviderAdapter,
    private readonly geminiAdapter?: AIProviderAdapter,
    private readonly youtubeAdapter?: YouTubeAdapter,
  ) {}

  async getTodosAndProfile(studentId: string): Promise<{
    todos: LearningTodoTask[];
    profile: StudentAdaptiveProfile;
  }> {
    const [todos, existingProfile] = await Promise.all([
      this.repo.listTodosByStudent(studentId),
      this.repo.getProfile(studentId),
    ]);

    const profile: StudentAdaptiveProfile = existingProfile ?? {
      studentId,
      conceptsMastered: [],
      conceptsRequiringRevision: [],
      previousScores: [],
      currentScorePercentage: 0,
      performanceImprovementDelta: 0,
      repeatedMistakes: [],
      attemptsByConcept: {},
      timeByConceptSeconds: {},
      workingLearningPreference: 'step-by-step with real-world analogies',
      preferenceNote:
        'Working preference inferred from performance; editable anytime by the student.',
      updatedAt: new Date().toISOString(),
    };

    return { todos, profile };
  }

  async updateWorkingPreference(
    studentId: string,
    workingLearningPreference: string,
  ): Promise<StudentAdaptiveProfile> {
    const { profile } = await this.getTodosAndProfile(studentId);
    return this.repo.upsertProfile({
      ...profile,
      workingLearningPreference,
      preferenceNote: 'Updated by student preference.',
      updatedAt: new Date().toISOString(),
    });
  }

  async processAssessmentResults(assessment: PostLessonAssessmentRecord): Promise<{
    todos: LearningTodoTask[];
    profile: StudentAdaptiveProfile;
  }> {
    const history = (await this.postLessonRepo.listByStudent(assessment.studentId)).filter(
      (a) => a.status === 'submitted' && a.scores,
    );

    const { profile: existingProfile } = await this.getTodosAndProfile(assessment.studentId);
    const concepts = assessment.conceptPerformance ?? [];

    const masteredSet = new Set(existingProfile.conceptsMastered);
    const revisionSet = new Set(existingProfile.conceptsRequiringRevision);
    const attemptsByConcept = { ...existingProfile.attemptsByConcept };
    const timeByConceptSeconds = { ...existingProfile.timeByConceptSeconds };
    const repeatedMistakesMap = new Map(
      existingProfile.repeatedMistakes.map((m) => [m.concept, { ...m }]),
    );

    for (const cp of concepts) {
      attemptsByConcept[cp.concept] = (attemptsByConcept[cp.concept] ?? 0) + 1;
      timeByConceptSeconds[cp.concept] =
        (timeByConceptSeconds[cp.concept] ?? 0) + cp.averageTimeSeconds;

      const isStrong = cp.result === 'Mastered' || cp.result === 'Good Understanding';
      if (isStrong) {
        masteredSet.add(cp.concept);
        revisionSet.delete(cp.concept);

        const existingTask = await this.repo.findTodoByStudentAndTopic(
          assessment.studentId,
          cp.concept,
        );
        if (existingTask && existingTask.status !== 'completed') {
          await this.repo.updateTodo({
            ...existingTask,
            currentUnderstandingLevel: cp.result,
            status: 'completed',
          });
        }
      } else {
        revisionSet.add(cp.concept);
        masteredSet.delete(cp.concept);

        const prevEntry = repeatedMistakesMap.get(cp.concept);
        repeatedMistakesMap.set(cp.concept, {
          concept: cp.concept,
          count: (prevEntry?.count ?? 0) + 1,
          lastMistake: `${cp.result} (${cp.scorePercentage}%) in ${assessment.lessonTitle}`,
        });

        const copy = buildTodoCopy(assessment.lessonTitle, cp.concept, cp.result);
        const existingTask = await this.repo.findTodoByStudentAndTopic(
          assessment.studentId,
          cp.concept,
        );

        await this.repo.upsertTodoByTopic({
          studentId: assessment.studentId,
          sourceAssessmentId: assessment.id,
          lessonTitle: assessment.lessonTitle,
          topicName: cp.concept,
          title: copy.title,
          reason: copy.reason,
          currentUnderstandingLevel: cp.result,
          priority: copy.priority,
          recommendedTeachingApproach: copy.approach,
          status:
            existingTask?.status === 'completed' ? 'pending' : (existingTask?.status ?? 'pending'),
          previousExplanationsUsed: existingTask?.previousExplanationsUsed ?? [],
          attempts: existingTask?.attempts ?? 0,
        });
      }
    }

    const latestPct = assessment.scores?.percentage ?? 0;
    const prevScores = history
      .slice(1)
      .map((h) => h.scores?.percentage ?? 0)
      .reverse();
    const prevLast = prevScores.length > 0 ? prevScores[prevScores.length - 1]! : latestPct;

    const inferredPreference =
      revisionSet.size >= 2
        ? 'simpler English, one small concept at a time with real-world analogies'
        : existingProfile.workingLearningPreference;

    const updatedProfile = await this.repo.upsertProfile({
      studentId: assessment.studentId,
      conceptsMastered: Array.from(masteredSet),
      conceptsRequiringRevision: Array.from(revisionSet),
      previousScores: [...existingProfile.previousScores, latestPct],
      currentScorePercentage: latestPct,
      performanceImprovementDelta: latestPct - prevLast,
      repeatedMistakes: Array.from(repeatedMistakesMap.values()),
      attemptsByConcept,
      timeByConceptSeconds,
      workingLearningPreference: inferredPreference,
      preferenceNote: existingProfile.preferenceNote,
      updatedAt: new Date().toISOString(),
    });

    const todos = await this.repo.listTodosByStudent(assessment.studentId);
    return { todos, profile: updatedProfile };
  }

  async startOrContinueTeaching(
    studentId: string,
    taskId: string,
    studentResponse?: string,
  ): Promise<{ task: LearningTodoTask; step: RemedialTeachingStep }> {
    const task = await this.repo.findTodoById(taskId);
    if (!task) throw new HttpError(404, 'Learning To-Do task not found');
    if (task.studentId !== studentId) throw new HttpError(403, 'Forbidden: ownership required');

    const { profile } = await this.getTodosAndProfile(studentId);
    const stepNumber = task.previousExplanationsUsed.length + 1;

    let step: RemedialTeachingStep | null = null;

    if (this.aiAdapter.isConfigured()) {
      try {
        const raw = await this.aiAdapter.generate({
          task: 'explanation',
          systemPrompt: [
            'You are FOCUSLY Adaptive Remedial Tutor running on Gemma 3 4B.',
            'Start from fundamentals using simple English, explain ONE concept at a time, use a real-world analogy, break into small parts, give a practical example, and ask one small check question.',
            'CRITICAL: Do NOT repeat any explanation listed in previousExplanationsUsed.',
            'Return strict JSON: {"explanation": string, "realWorldAnalogy": string, "practicalExample": string, "checkQuestion": string}.',
          ].join(' '),
          userPrompt: JSON.stringify({
            topicName: task.topicName,
            lessonTitle: task.lessonTitle,
            currentUnderstandingLevel: task.currentUnderstandingLevel,
            workingLearningPreference: profile.workingLearningPreference,
            previousExplanationsUsed: task.previousExplanationsUsed,
            studentResponse: studentResponse ?? 'Starting revision now',
          }),
          timeoutMs: 15_000,
          maxTokens: 500,
        });
        const parsed = gemmaTeachingSchema.safeParse(JSON.parse(raw.rawText));
        if (parsed.success) {
          step = {
            taskId: task.id,
            topicName: task.topicName,
            stepNumber,
            ...parsed.data,
            ...(studentResponse ? { adaptedFromStudentResponse: studentResponse } : {}),
          };
        }
      } catch {
        // Fallback to fresh non-repeating analogy step below
      }
    }

    if (!step) {
      const analogyBank = [
        `Think of ${task.topicName} like a blueprint and building blocks in everyday life: each piece has one clear responsibility.`,
        `Imagine ${task.topicName} as a universal remote control: the same button triggers different behavior depending on the device.`,
        `Picture ${task.topicName} as a simplified dashboard that hides complex wiring behind clean controls.`,
      ];
      const analogy = analogyBank[(stepNumber - 1) % analogyBank.length]!;
      step = {
        taskId: task.id,
        topicName: task.topicName,
        stepNumber,
        explanation: studentResponse
          ? `Building on your answer ("${studentResponse.slice(0, 80)}"), let's focus on ${task.topicName} in ${task.lessonTitle} step by step in plain English.`
          : `Let's learn ${task.topicName} from the very basics in simple English, one small step at a time.`,
        realWorldAnalogy: analogy,
        practicalExample: `In ${task.lessonTitle}, write a small 5-line example demonstrating ${task.topicName} with clear inputs and outputs.`,
        checkQuestion: `In one or two simple sentences, how would you explain ${task.topicName} using this analogy?`,
        ...(studentResponse ? { adaptedFromStudentResponse: studentResponse } : {}),
      };
    }

    const sceneInstruction = buildVisualSceneInstruction(task.topicName);
    const videoResult = await recommendVideosForWeakConcept({
      topicName: task.topicName,
      lessonTitle: task.lessonTitle,
      understandingLevel: task.currentUnderstandingLevel,
      gemmaAdapter: this.aiAdapter,
      geminiAdapter: this.geminiAdapter,
      youtubeAdapter: this.youtubeAdapter,
    });

    step = {
      ...step,
      sceneInstruction,
      videos: videoResult.videos,
      videoStatus: videoResult.videoStatus,
      videoFallbackMessage: videoResult.videoFallbackMessage,
      optimizedVideoQuery: videoResult.optimizedVideoQuery,
    };

    const updatedTask = await this.repo.updateTodo({
      ...task,
      status: 'in_progress',
      previousExplanationsUsed: [...task.previousExplanationsUsed, step.explanation],
    });

    return { task: updatedTask, step };
  }

  async generateReassessment(
    studentId: string,
    taskId: string,
  ): Promise<{ task: LearningTodoTask; questions: PublicRemedialQuestion[] }> {
    const task = await this.repo.findTodoById(taskId);
    if (!task) throw new HttpError(404, 'Learning To-Do task not found');
    if (task.studentId !== studentId) throw new HttpError(403, 'Forbidden: ownership required');

    const priorAssessments = await this.postLessonRepo.listByStudent(studentId);
    const seenPrompts = new Set(
      priorAssessments.flatMap((a) => a.questions.map((q) => q.prompt.trim().toLowerCase())),
    );

    let generated: RemedialQuestion[] = [];

    if (this.aiAdapter.isConfigured()) {
      try {
        const raw = await this.aiAdapter.generate({
          task: 'assessment_draft',
          systemPrompt: [
            'Generate 3 NEW remedial reassessment questions for the weak topic.',
            'Do NOT repeat any previously asked prompt.',
            'Return JSON: {"questions": [{"type": "mcq"|"short_answer", "prompt": string, "options"?: [{"id":"a","text":string},...], "correctOptionId"?: string, "explanation": string}]}.',
          ].join(' '),
          userPrompt: JSON.stringify({
            topicName: task.topicName,
            lessonTitle: task.lessonTitle,
            attemptNumber: task.attempts + 1,
          }),
          timeoutMs: 15_000,
          maxTokens: 900,
        });
        const parsed = gemmaReassessmentSchema.safeParse(JSON.parse(raw.rawText));
        if (parsed.success) {
          generated = parsed.data.questions
            .filter((q) => !seenPrompts.has(q.prompt.trim().toLowerCase()))
            .map((q, idx) => ({
              id: `rem-${task.id}-a${task.attempts + 1}-q${idx + 1}-${crypto.randomUUID().slice(0, 4)}`,
              topicName: task.topicName,
              type: q.type,
              prompt: q.prompt,
              options: q.options,
              correctOptionId: q.correctOptionId,
              explanation: q.explanation,
            }));
        }
      } catch {
        // Fallback below
      }
    }

    if (generated.length < 2) {
      const attemptTag = task.attempts + 1;
      generated = [
        {
          id: `rem-${task.id}-a${attemptTag}-q1`,
          topicName: task.topicName,
          type: 'mcq',
          prompt: `[Remedial Check #${attemptTag}] Which example best demonstrates ${task.topicName} in ${task.lessonTitle}?`,
          options: [
            {
              id: 'a',
              text: `Using ${task.topicName} cleanly to structure reusable and maintainable behavior`,
            },
            { id: 'b', text: `Ignoring ${task.topicName} and copying code everywhere` },
            { id: 'c', text: `Breaking encapsulation and hardcoding state` },
          ],
          correctOptionId: 'a',
          explanation: `${task.topicName} improves structure and reusability.`,
        },
        {
          id: `rem-${task.id}-a${attemptTag}-q2`,
          topicName: task.topicName,
          type: 'short_answer',
          prompt: `[Remedial Check #${attemptTag}] Explain ${task.topicName} in your own words with one practical example.`,
          explanation: `A strong explanation states why ${task.topicName} is useful and gives a concrete example.`,
        },
      ];
    }

    await this.repo.savePendingReassessment(task.id, generated);

    return {
      task,
      questions: generated.map((q) => ({
        id: q.id,
        topicName: q.topicName,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
      })),
    };
  }

  async submitReassessment(
    studentId: string,
    taskId: string,
    input: SubmitRemedialReassessmentInput,
  ): Promise<RemedialReassessmentComparison> {
    const task = await this.repo.findTodoById(taskId);
    if (!task) throw new HttpError(404, 'Learning To-Do task not found');
    if (task.studentId !== studentId) throw new HttpError(403, 'Forbidden: ownership required');

    const questions = await this.repo.getPendingReassessment(task.id);
    if (!questions || questions.length === 0) {
      throw new HttpError(409, 'Start a remedial reassessment before submitting answers.');
    }

    const answerMap = new Map(input.answers.map((a) => [a.questionId, a]));
    let totalScore = 0;

    for (const q of questions) {
      const ans = answerMap.get(q.id);
      if (q.type === 'mcq') {
        if (ans?.selectedOptionId && ans.selectedOptionId === q.correctOptionId) {
          totalScore += 1;
        }
      } else {
        const text = (ans?.textAnswer ?? '').trim();
        const words = text.split(/\s+/).filter(Boolean);
        if (words.length >= 6) {
          totalScore += 1;
        } else if (words.length >= 3) {
          totalScore += 0.5;
        }
      }
    }

    const currentScorePercentage = Math.round((totalScore / questions.length) * 100);
    const sourceAssessment = await this.postLessonRepo.findById(task.sourceAssessmentId);
    const prevConceptPerf = sourceAssessment?.conceptPerformance?.find(
      (c) => c.concept === task.topicName,
    );
    const previousScorePercentage = prevConceptPerf?.scorePercentage ?? 0;
    const improvementDelta = currentScorePercentage - previousScorePercentage;
    const understandingSufficient = currentScorePercentage >= 70;

    const updatedTask = await this.repo.updateTodo({
      ...task,
      attempts: task.attempts + 1,
      status: understandingSufficient ? 'completed' : 'in_progress',
      currentUnderstandingLevel: understandingSufficient
        ? 'Good Understanding'
        : task.currentUnderstandingLevel,
      recommendedTeachingApproach: understandingSufficient
        ? task.recommendedTeachingApproach
        : 'Use a simpler everyday analogy, provide one more guided example, and retry targeted practice.',
    });

    const { profile } = await this.getTodosAndProfile(studentId);
    const masteredSet = new Set(profile.conceptsMastered);
    const revisionSet = new Set(profile.conceptsRequiringRevision);
    if (understandingSufficient) {
      masteredSet.add(task.topicName);
      revisionSet.delete(task.topicName);
    } else {
      revisionSet.add(task.topicName);
    }

    const updatedProfile = await this.repo.upsertProfile({
      ...profile,
      conceptsMastered: Array.from(masteredSet),
      conceptsRequiringRevision: Array.from(revisionSet),
      previousScores: [...profile.previousScores, currentScorePercentage],
      currentScorePercentage,
      performanceImprovementDelta: improvementDelta,
      attemptsByConcept: {
        ...profile.attemptsByConcept,
        [task.topicName]: (profile.attemptsByConcept[task.topicName] ?? 0) + 1,
      },
      timeByConceptSeconds: {
        ...profile.timeByConceptSeconds,
        [task.topicName]:
          (profile.timeByConceptSeconds[task.topicName] ?? 0) + input.timeSpentSeconds,
      },
      updatedAt: new Date().toISOString(),
    });

    return {
      task: updatedTask,
      previousScorePercentage,
      currentScorePercentage,
      improvementDelta,
      understandingSufficient,
      feedbackSummary: understandingSufficient
        ? `Great improvement on ${task.topicName}: ${previousScorePercentage}% -> ${currentScorePercentage}% (+${improvementDelta}%). Task marked completed!`
        : `Score on ${task.topicName}: ${currentScorePercentage}% (previous: ${previousScorePercentage}%). Let's try another simpler example and practice.`,
      nextStepRecommendation: understandingSufficient
        ? 'Move on to the next To-Do topic or advance in your roadmap.'
        : 'Click "Continue Revision" for a simpler explanation and a new real-world example.',
      profile: updatedProfile,
    };
  }
}
