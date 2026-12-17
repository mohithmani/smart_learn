import {
  postLessonQuestionSchema,
  type ConceptPerformanceResult,
  type ConceptUnderstandingLevel,
  type LessonSession,
  type PostLessonAnswerInput,
  type PostLessonAssessmentRecord,
  type PostLessonDashboardSummary,
  type PostLessonDifficulty,
  type PostLessonQuestion,
  type PostLessonQuestionEvaluation,
  type PublicPostLessonAssessmentRecord,
  type SubmitPostLessonAssessmentInput,
} from '@focusly/shared';
import { z } from 'zod';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import { HttpError } from '../auth/auth.service.js';
import type { LessonSessionRepository } from '../lessons/lessonSession.repository.js';
import type { MasteryService } from '../mastery/mastery.service.js';
import type { RemedialService } from '../remedial/remedial.service.js';
import type { PostLessonAssessmentRepository } from './postLessonAssessment.repository.js';

const gemmaQuestionsSchema = z.object({
  questions: z.array(postLessonQuestionSchema).min(1),
});

const gemmaEvalSchema = z.object({
  score: z.number().min(0).max(1),
  explanation: z.string().min(3),
  misconception: z.string().optional(),
});

export function toPublicPostLessonRecord(
  record: PostLessonAssessmentRecord,
): PublicPostLessonAssessmentRecord {
  return {
    ...record,
    questions: record.questions.map((q) => ({
      id: q.id,
      difficulty: q.difficulty,
      type: q.type,
      conceptName: q.conceptName,
      prompt: q.prompt,
      options: q.options,
    })),
  };
}

function classifyConceptScore(pct: number): ConceptUnderstandingLevel {
  if (pct >= 85) return 'Mastered';
  if (pct >= 70) return 'Good Understanding';
  if (pct >= 50) return 'Needs More Practice';
  if (pct >= 25) return 'Poor Understanding';
  return 'Not Yet Understood';
}

function synthesizeLessonQuestion(
  session: LessonSession,
  concept: string,
  difficulty: PostLessonDifficulty,
  indexInLevel: number,
): PostLessonQuestion {
  const qNum = indexInLevel + 1;
  const id = `pla-${difficulty}-${qNum}`;

  if (difficulty === 'easy') {
    if (indexInLevel % 2 === 0) {
      return {
        id,
        difficulty: 'easy',
        type: 'mcq',
        conceptName: concept,
        prompt: `[Easy #${qNum}] In "${session.title}", which statement accurately identifies ${concept}?`,
        options: [
          {
            id: 'a',
            text: `${concept} is a core concept taught in ${session.title} for structured problem solving`,
          },
          { id: 'b', text: `${concept} means bypassing all type and boundary checks` },
          { id: 'c', text: `${concept} cannot be used alongside modular design` },
          { id: 'd', text: `${concept} is only used for styling static HTML` },
        ],
        correctOptionId: 'a',
        explanation: `${concept} is a core principle covered in "${session.title}".`,
      };
    }
    return {
      id,
      difficulty: 'easy',
      type: 'fill_blank',
      conceptName: concept,
      prompt: `[Easy #${qNum}] Fill in the blank: One of the core concepts taught in "${session.title}" is ________ (exact concept name).`,
      expectedAnswer: concept,
      explanation: `The taught concept is "${concept}".`,
    };
  }

  if (difficulty === 'medium') {
    if (indexInLevel % 2 === 0) {
      return {
        id,
        difficulty: 'medium',
        type: 'mcq',
        conceptName: concept,
        prompt: `[Medium #${qNum}] How do you apply ${concept} effectively in a practical "${session.title}" scenario?`,
        options: [
          {
            id: 'a',
            text: `Apply ${concept} cleanly with clear boundaries and connect it to related lesson concepts`,
          },
          { id: 'b', text: `Duplicate all logic manually instead of using ${concept}` },
          { id: 'c', text: `Disable verification and ignore how ${concept} interacts with state` },
          { id: 'd', text: `Hardcode global mutable state for ${concept}` },
        ],
        correctOptionId: 'a',
        explanation: `Applying ${concept} cleanly with clear boundaries improves maintainability.`,
      };
    }
    return {
      id,
      difficulty: 'medium',
      type: 'short_answer',
      conceptName: concept,
      prompt: `[Medium #${qNum}] Explain with a practical example how ${concept} relates to the other concepts taught in "${session.title}".`,
      explanation: `Strong answers explain how ${concept} connects to the lesson objectives.`,
    };
  }

  return {
    id,
    difficulty: 'hard',
    type: 'practical_scenario',
    conceptName: concept,
    prompt: `[Hard #${qNum}] Real-world scenario: Design and debug a solution in "${session.title}" that relies on ${concept}. Explain edge cases, trade-offs, and verification steps.`,
    explanation: `Hard-level mastery requires applying ${concept} to real-world constraints and trade-offs.`,
  };
}

export class PostLessonAssessmentService {
  constructor(
    private readonly repo: PostLessonAssessmentRepository,
    private readonly lessonRepo: LessonSessionRepository,
    private readonly aiAdapter: AIProviderAdapter,
    private readonly masteryService?: MasteryService,
    private readonly remedialService?: RemedialService,
  ) {}

  async generateForCompletedLesson(
    studentId: string,
    sessionId: string,
  ): Promise<PublicPostLessonAssessmentRecord> {
    const session = await this.lessonRepo.findById(sessionId);
    if (!session) throw new HttpError(404, 'Lesson session not found');
    if (session.userId !== studentId) throw new HttpError(403, 'Forbidden: ownership required');
    if (session.status !== 'completed') {
      throw new HttpError(
        409,
        'Complete the lesson session before starting the post-lesson assessment.',
      );
    }

    const existing = await this.repo.findBySessionId(studentId, sessionId);
    if (existing) {
      return toPublicPostLessonRecord(existing);
    }

    const conceptsCovered =
      session.concepts && session.concepts.length > 0
        ? session.concepts
        : session.objectives.map((o, i) => `Concept ${i + 1}: ${o.slice(0, 40)}`);

    const questions: PostLessonQuestion[] = [];
    const seenPrompts = new Set<string>();

    const tryGenerateDifficultyViaGemma = async (
      difficulty: PostLessonDifficulty,
    ): Promise<PostLessonQuestion[]> => {
      if (!this.aiAdapter.isConfigured()) return [];
      try {
        const raw = await this.aiAdapter.generate({
          task: 'diagnostic_question',
          systemPrompt: [
            'You are FOCUSLY Post-Lesson Assessment Generator running on Gemma 3 4B.',
            `Generate EXACTLY 10 unique ${difficulty}-difficulty questions grounded ONLY in the completed lesson content.`,
            'Respond ONLY with valid JSON: {"questions": [...]}.',
          ].join(' '),
          userPrompt: JSON.stringify({
            lessonTitle: session.title,
            difficulty,
            requiredCount: 10,
            conceptsCovered,
            explanation: session.explanation,
            examples: session.examples,
            studentNotes: session.annotations.map((a) => a.note),
          }),
          timeoutMs: 20_000,
          maxTokens: 2200,
        });
        const parsed = gemmaQuestionsSchema.safeParse(JSON.parse(raw.rawText));
        if (!parsed.success) return [];
        const unique: PostLessonQuestion[] = [];
        for (const q of parsed.data.questions) {
          const norm = q.prompt.trim().toLowerCase();
          if (!seenPrompts.has(norm)) {
            seenPrompts.add(norm);
            unique.push({ ...q, difficulty });
          }
        }
        return unique.slice(0, 10);
      } catch {
        return [];
      }
    };

    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const gemmaQs = await tryGenerateDifficultyViaGemma(difficulty);
      const levelQuestions = [...gemmaQs];

      let fallbackIdx = 0;
      while (levelQuestions.length < 10) {
        const concept = conceptsCovered[fallbackIdx % conceptsCovered.length]!;
        const candidate = synthesizeLessonQuestion(session, concept, difficulty, fallbackIdx);
        const norm = candidate.prompt.trim().toLowerCase();
        if (!seenPrompts.has(norm)) {
          seenPrompts.add(norm);
          levelQuestions.push(candidate);
        }
        fallbackIdx += 1;
      }

      questions.push(...levelQuestions.slice(0, 10));
    }

    const created = await this.repo.create({
      studentId,
      sessionId: session.id,
      lessonId: session.lessonId,
      lessonTitle: session.title,
      conceptsCovered,
      questions,
      status: 'ready',
    });

    return toPublicPostLessonRecord(created);
  }

  private async evaluateAnswer(
    question: PostLessonQuestion,
    answer: PostLessonAnswerInput | undefined,
  ): Promise<PostLessonQuestionEvaluation> {
    const timeSpent = answer?.timeSpentSeconds ?? 0;

    if (question.type === 'mcq') {
      const isCorrect =
        Boolean(answer?.selectedOptionId) && answer?.selectedOptionId === question.correctOptionId;
      return {
        questionId: question.id,
        conceptName: question.conceptName,
        difficulty: question.difficulty,
        score: isCorrect ? 1 : 0,
        maxScore: 1,
        isCorrect,
        timeSpentSeconds: timeSpent,
        explanation: isCorrect ? 'Correct.' : question.explanation,
        misconception: isCorrect
          ? undefined
          : `Review ${question.conceptName}: selected option did not match the lesson principle.`,
      };
    }

    if (question.type === 'fill_blank') {
      const text = (answer?.textAnswer ?? '').trim().toLowerCase();
      const expected = (question.expectedAnswer ?? '').trim().toLowerCase();
      const isCorrect = Boolean(text && expected && (text === expected || text.includes(expected)));
      return {
        questionId: question.id,
        conceptName: question.conceptName,
        difficulty: question.difficulty,
        score: isCorrect ? 1 : 0,
        maxScore: 1,
        isCorrect,
        timeSpentSeconds: timeSpent,
        explanation: isCorrect
          ? 'Correct.'
          : `Expected "${question.expectedAnswer}". ${question.explanation}`,
        misconception: isCorrect
          ? undefined
          : `Terminology or definition gap on ${question.conceptName}.`,
      };
    }

    const text = (answer?.textAnswer ?? '').trim();
    if (!text) {
      return {
        questionId: question.id,
        conceptName: question.conceptName,
        difficulty: question.difficulty,
        score: 0,
        maxScore: 1,
        isCorrect: false,
        timeSpentSeconds: timeSpent,
        explanation: `No answer provided. ${question.explanation}`,
        misconception: `Unanswered application question for ${question.conceptName}.`,
      };
    }

    if (this.aiAdapter.isConfigured()) {
      try {
        const raw = await this.aiAdapter.generate({
          task: 'grading_rubric',
          systemPrompt: [
            'You are FOCUSLY Gemma 3 4B Evaluator.',
            'Evaluate conceptual understanding, application, problem-solving, and identify any misconception.',
            'Return JSON: {"score": number (0..1), "explanation": string, "misconception"?: string}.',
          ].join(' '),
          userPrompt: JSON.stringify({
            concept: question.conceptName,
            difficulty: question.difficulty,
            prompt: question.prompt,
            studentAnswer: text,
            timeSpentSeconds: timeSpent,
          }),
          timeoutMs: 12_000,
          maxTokens: 300,
        });
        const parsed = gemmaEvalSchema.safeParse(JSON.parse(raw.rawText));
        if (parsed.success) {
          const score = Number(parsed.data.score.toFixed(2));
          return {
            questionId: question.id,
            conceptName: question.conceptName,
            difficulty: question.difficulty,
            score,
            maxScore: 1,
            isCorrect: score >= 0.7,
            timeSpentSeconds: timeSpent,
            explanation: parsed.data.explanation,
            misconception: parsed.data.misconception,
          };
        }
      } catch {
        // Fallback below if Ollama is unavailable
      }
    }

    const words = text.split(/\s+/).filter(Boolean);
    const hasReasoning =
      /\b(because|therefore|since|so that|ensures|allows|prevents|example)\b/i.test(text);
    const score = words.length >= 10 && hasReasoning ? 1 : words.length >= 6 ? 0.5 : 0.2;
    return {
      questionId: question.id,
      conceptName: question.conceptName,
      difficulty: question.difficulty,
      score,
      maxScore: 1,
      isCorrect: score >= 0.7,
      timeSpentSeconds: timeSpent,
      explanation:
        score >= 0.7
          ? 'Clear conceptual explanation and application.'
          : `Partial or brief answer. ${question.explanation}`,
      misconception:
        score >= 0.7 ? undefined : `Needs deeper practical explanation of ${question.conceptName}.`,
    };
  }

  async submitAndEvaluate(
    studentId: string,
    assessmentId: string,
    input: SubmitPostLessonAssessmentInput,
  ): Promise<PublicPostLessonAssessmentRecord> {
    const record = await this.repo.findById(assessmentId);
    if (!record) throw new HttpError(404, 'Post-lesson assessment not found');
    if (record.studentId !== studentId) throw new HttpError(403, 'Forbidden: ownership required');
    if (record.status === 'submitted') {
      throw new HttpError(409, 'This post-lesson assessment has already been submitted.');
    }

    const answerByQId = new Map(input.answers.map((a) => [a.questionId, a]));
    const evaluations: PostLessonQuestionEvaluation[] = [];

    for (const q of record.questions) {
      evaluations.push(await this.evaluateAnswer(q, answerByQId.get(q.id)));
    }

    const sumDifficulty = (d: PostLessonDifficulty) =>
      Number(
        evaluations
          .filter((e) => e.difficulty === d)
          .reduce((acc, e) => acc + e.score, 0)
          .toFixed(2),
      );

    const easyScore = sumDifficulty('easy');
    const mediumScore = sumDifficulty('medium');
    const hardScore = sumDifficulty('hard');
    const totalScore = Number((easyScore + mediumScore + hardScore).toFixed(2));
    const percentage = Math.round((totalScore / 30) * 100);

    const conceptPerformance: ConceptPerformanceResult[] = record.conceptsCovered.map((concept) => {
      const items = evaluations.filter((e) => e.conceptName === concept);
      const avgPct =
        items.length > 0
          ? Math.round((items.reduce((acc, i) => acc + i.score, 0) / items.length) * 100)
          : 0;
      const avgTime =
        items.length > 0
          ? Math.round(items.reduce((acc, i) => acc + i.timeSpentSeconds, 0) / items.length)
          : 0;
      return {
        concept,
        result: classifyConceptScore(avgPct),
        scorePercentage: avgPct,
        averageTimeSeconds: avgTime,
      };
    });

    if (this.masteryService) {
      for (const cp of conceptPerformance) {
        const conceptId = `concept-${cp.concept.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        await this.masteryService.recordScoredEvidence(studentId, conceptId, cp.concept, {
          sourceType: 'diagnostic_assessment',
          sourceId: `${record.id}:${conceptId}`,
          summary: `Post-lesson assessment (${cp.result}, ${cp.scorePercentage}%)`,
          score: cp.scorePercentage,
          maxScore: 100,
          recordedAt: new Date().toISOString(),
        });
      }
    }

    const strengths = conceptPerformance
      .filter((c) => c.result === 'Mastered' || c.result === 'Good Understanding')
      .map((c) => `${c.concept} (${c.result} — ${c.scorePercentage}%)`);

    const weakAreas = conceptPerformance
      .filter(
        (c) =>
          c.result === 'Needs More Practice' ||
          c.result === 'Poor Understanding' ||
          c.result === 'Not Yet Understood',
      )
      .map((c) => `${c.concept} (${c.result} — ${c.scorePercentage}%)`);

    const totalTimeSeconds =
      input.totalTimeSeconds > 0
        ? input.totalTimeSeconds
        : evaluations.reduce((acc, e) => acc + e.timeSpentSeconds, 0);
    const rushedCount = evaluations.filter((e) => e.timeSpentSeconds < 5 && !e.isCorrect).length;
    const slowCount = evaluations.filter((e) => e.timeSpentSeconds > 60).length;

    const timeAnalysis = `Completed in ${totalTimeSeconds}s (avg ${Math.round(
      totalTimeSeconds / Math.max(1, evaluations.length),
    )}s/question). ${
      rushedCount > 0
        ? `${rushedCount} incorrect answer(s) were submitted quickly (<5s) — slow down and read carefully. `
        : ''
    }${
      slowCount > 0
        ? `${slowCount} question(s) took >60s, indicating higher cognitive load on those concepts.`
        : 'Steady pacing across questions.'
    }`;

    const updated = await this.repo.update({
      ...record,
      status: 'submitted',
      answers: input.answers,
      totalTimeSeconds,
      scores: {
        easyScore,
        mediumScore,
        hardScore,
        totalScore,
        maxScore: 30,
        percentage,
      },
      evaluations,
      conceptPerformance,
      strengths,
      weakAreas,
      timeAnalysis,
      assessedAt: new Date().toISOString(),
    });

    if (this.remedialService) {
      await this.remedialService.processAssessmentResults(updated);
    }

    return toPublicPostLessonRecord(updated);
  }

  async getDashboardSummary(studentId: string): Promise<PostLessonDashboardSummary> {
    const all = await this.repo.listByStudent(studentId);
    const submitted = all.filter((r) => r.status === 'submitted' && r.scores);

    const overallAveragePercentage =
      submitted.length > 0
        ? Math.round(
            submitted.reduce((acc, r) => acc + (r.scores?.percentage ?? 0), 0) / submitted.length,
          )
        : 0;

    const latest = submitted[0] ?? null;

    return {
      totalAssessments: submitted.length,
      overallAveragePercentage,
      latestScores: latest?.scores ?? null,
      totalTimeSeconds: submitted.reduce((acc, r) => acc + (r.totalTimeSeconds ?? 0), 0),
      conceptPerformance: latest?.conceptPerformance ?? [],
      strengths: latest?.strengths ?? [],
      weakAreas: latest?.weakAreas ?? [],
      history: submitted.map(toPublicPostLessonRecord),
    };
  }
}
