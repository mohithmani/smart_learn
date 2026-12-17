import {
  generatedQuestionSchema,
  learnerProfileInputSchema,
  THREE_LEVEL_QUESTION_TYPES,
  type ConceptPerformanceItem,
  type GeneratedThreeLevelQuestion,
  type LevelEvaluationSummary,
  type PublicThreeLevelAssessmentSession,
  type QuestionEvaluationResult,
  type RoadmapItem,
  type SpecializationSyllabus,
  type StartThreeLevelAssessmentInput,
  type SyllabusTopic,
  type ThreeLevelAnswer,
  type ThreeLevelAssessmentSession,
  type ThreeLevelDifficulty,
  type ThreeLevelFinalReport,
  type ThreeLevelQuestionType,
} from '@focusly/shared';
import { z } from 'zod';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import { HttpError } from '../auth/auth.service.js';
import { findCsSyllabusById } from '../catalogue/csSpecializations.data.js';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryService } from '../mastery/mastery.service.js';
import type { RoadmapRepository } from '../roadmaps/roadmap.repository.js';
import type { ThreeLevelAssessmentRepository } from './threeLevelAssessment.repository.js';

const gemmaQuestionBatchSchema = z.object({
  questions: z.array(generatedQuestionSchema).min(1),
});

const gemmaRubricGradeSchema = z.object({
  score: z.number().min(0).max(1),
  feedback: z.string().min(3),
  reasoningDemonstrated: z.boolean(),
});

function sanitizeQuestion(q: GeneratedThreeLevelQuestion) {
  return {
    id: q.id,
    level: q.level,
    questionNumber: q.questionNumber,
    type: q.type,
    conceptId: q.conceptId,
    conceptName: q.conceptName,
    prompt: q.prompt,
    options: q.options,
  };
}

export function toPublicThreeLevelSession(
  session: ThreeLevelAssessmentSession,
): PublicThreeLevelAssessmentSession {
  return {
    ...session,
    levels: {
      easy: {
        questions: session.levels.easy.questions.map(sanitizeQuestion),
        answers: session.levels.easy.answers,
        evaluation: session.levels.easy.evaluation,
        generationSource: session.levels.easy.generationSource,
      },
      medium: {
        questions: session.levels.medium.questions.map(sanitizeQuestion),
        answers: session.levels.medium.answers,
        evaluation: session.levels.medium.evaluation,
        generationSource: session.levels.medium.generationSource,
      },
      difficult: {
        questions: session.levels.difficult.questions.map(sanitizeQuestion),
        answers: session.levels.difficult.answers,
        evaluation: session.levels.difficult.evaluation,
        generationSource: session.levels.difficult.generationSource,
      },
    },
  };
}

function getRelevantTopics(
  syllabus: SpecializationSyllabus,
  selectedConceptIds: string[],
  level: ThreeLevelDifficulty,
): SyllabusTopic[] {
  const allTopics = syllabus.levels.flatMap((l) => l.topics);
  const selectedSet = new Set(selectedConceptIds);
  const selectedTopics = allTopics.filter(
    (t) => selectedSet.has(t.id) || selectedSet.has(t.conceptId),
  );

  if (selectedTopics.length > 0) {
    // Supplement with level-appropriate syllabus topics so all 10 questions stay grounded in specialization
    const levelRange = level === 'easy' ? [1, 2] : level === 'medium' ? [2, 3] : [3, 4, 5];
    const levelTopics = syllabus.levels
      .filter((l) => levelRange.includes(l.level))
      .flatMap((l) => l.topics);
    const merged = [...selectedTopics];
    for (const lt of levelTopics) {
      if (!merged.some((m) => m.id === lt.id)) merged.push(lt);
    }
    return merged;
  }

  return allTopics;
}

function synthesizeContextQuestion(
  syllabus: SpecializationSyllabus,
  topic: SyllabusTopic,
  level: ThreeLevelDifficulty,
  questionNumber: number,
  type: ThreeLevelQuestionType,
  additionalKnowledge: string,
): GeneratedThreeLevelQuestion {
  const id = `${level}-q${questionNumber}-${topic.id}`;
  const tool = topic.tools[0] ?? syllabus.importantTechnologies[0] ?? syllabus.name;
  const skill = topic.skills[0] ?? topic.title;
  const extraHint = additionalKnowledge.trim()
    ? ` (Considering your background: ${additionalKnowledge.trim().slice(0, 80)})`
    : '';

  if (type === 'mcq') {
    const difficultyLabel =
      level === 'easy' ? 'foundational' : level === 'medium' ? 'applied' : 'architectural';
    return {
      id,
      level,
      questionNumber,
      type: 'mcq',
      conceptId: topic.conceptId,
      conceptName: topic.title,
      prompt: `[${level.toUpperCase()}] In ${syllabus.name}, which practice best supports ${difficultyLabel} ${topic.title} using ${tool}?${extraHint}`,
      options: [
        {
          id: 'a',
          text: `${topic.learningObjectives[0] ?? `Apply ${skill} systematically`}`,
        },
        {
          id: 'b',
          text: `Bypass ${skill} and skip validation checks in production`,
        },
        {
          id: 'c',
          text: `Hardcode environment-specific values directly into source files`,
        },
        {
          id: 'd',
          text: `Ignore prerequisites and deploy without testing`,
        },
      ],
      correctOptionIds: ['a'],
      explanation: `${topic.title} relies on ${topic.learningObjectives[0] ?? skill} with ${tool}.`,
    };
  }

  if (type === 'multi_select') {
    const s1 = topic.skills[0] ?? skill;
    const s2 = topic.tools[0] ?? tool;
    return {
      id,
      level,
      questionNumber,
      type: 'multi_select',
      conceptId: topic.conceptId,
      conceptName: topic.title,
      prompt: `[${level.toUpperCase()}] Select ALL practices or tools directly associated with ${topic.title} in ${syllabus.name}:`,
      options: [
        { id: 'a', text: `${s1}` },
        { id: 'b', text: `${s2}` },
        { id: 'c', text: `Disabling input validation and audit logging` },
        { id: 'd', text: `Using unverified third-party binaries in production` },
      ],
      correctOptionIds: ['a', 'b'],
      explanation: `Both ${s1} and ${s2} are core components of ${topic.title}.`,
    };
  }

  if (type === 'fill_blank') {
    return {
      id,
      level,
      questionNumber,
      type: 'fill_blank',
      conceptId: topic.conceptId,
      conceptName: topic.title,
      prompt: `[${level.toUpperCase()}] Fill in the blank: In ${syllabus.name}, a primary recommended tool for ${topic.title} is ________.`,
      expectedAnswer: tool,
      explanation: `${tool} is a primary recommended tool for ${topic.title}.`,
    };
  }

  return {
    id,
    level,
    questionNumber,
    type,
    conceptId: topic.conceptId,
    conceptName: topic.title,
    prompt: `[${level.toUpperCase()}] (${type.replace('_', ' ')}) Explain how you would solve a ${level}-difficulty ${syllabus.name} challenge involving ${topic.title} (${topic.practicalExercises[0] ?? topic.description}). Include trade-offs and verification steps.${extraHint}`,
    evaluationRubric: `Must demonstrate conceptual understanding of ${topic.title}, accurate use of ${tool}, logical reasoning, practical application, and clear verification steps.`,
    explanation: `Strong answers address ${topic.learningObjectives.join(' ')} using ${tool}.`,
  };
}

export class ThreeLevelAssessmentService {
  constructor(
    private readonly repo: ThreeLevelAssessmentRepository,
    private readonly aiAdapter: AIProviderAdapter,
    private readonly profileRepo?: LearnerProfileRepository,
    private readonly masteryService?: MasteryService,
    private readonly roadmapRepo?: RoadmapRepository,
  ) {}

  private async generateLevelQuestions(
    syllabus: SpecializationSyllabus,
    selectedConceptIds: string[],
    additionalKnowledge: string,
    level: ThreeLevelDifficulty,
  ): Promise<{
    questions: GeneratedThreeLevelQuestion[];
    generationSource: 'gemini' | 'ollama-gemma' | 'syllabus-synthesized';
  }> {
    const topics = getRelevantTopics(syllabus, selectedConceptIds, level);
    const topicSummary = topics
      .slice(0, 12)
      .map(
        (t) =>
          `- id: ${t.id}, conceptId: ${t.conceptId}, title: "${t.title}", tools: [${t.tools.join(', ')}], objectives: [${t.learningObjectives.join('; ')}]`,
      )
      .join('\n');

    const desiredTypes: ThreeLevelQuestionType[] = [
      'mcq',
      'multi_select',
      'fill_blank',
      'short_answer',
      'practical_scenario',
      'technical_problem',
      'mcq',
      'practical_scenario',
      'short_answer',
      'technical_problem',
    ];

    if (this.aiAdapter.isConfigured()) {
      try {
        const systemPrompt = [
          'You are FOCUSLY Assessment Engine powered by Gemma 3 4B.',
          'Generate EXACTLY 10 structured JSON assessment questions for the requested specialization and difficulty level.',
          'Never invent unrelated topics outside the provided specialization syllabus and learner knowledge context.',
          'For mcq and multi_select, include 4 options with ids "a","b","c","d" and valid correctOptionIds.',
          'For fill_blank, include expectedAnswer. For short_answer, practical_scenario, technical_problem, include evaluationRubric.',
          'Return valid JSON matching: {"questions": [...]}.',
        ].join(' ');

        const userPrompt = JSON.stringify({
          specialization: syllabus.name,
          difficultyLevel: level,
          requiredCount: 10,
          questionTypesDistribution: desiredTypes,
          learnerDeclaredAdditionalKnowledge: additionalKnowledge || 'None provided',
          syllabusTopics: topicSummary,
        });

        const raw = await this.aiAdapter.generate({
          task: 'diagnostic_question',
          systemPrompt,
          userPrompt,
          timeoutMs: 25000,
          maxTokens: 2500,
        });

        const parsedJson = JSON.parse(raw.rawText) as unknown;
        const parsedBatch = gemmaQuestionBatchSchema.safeParse(parsedJson);
        if (parsedBatch.success && parsedBatch.data.questions.length === 10) {
          const normalized = parsedBatch.data.questions.map((q, idx) => ({
            ...q,
            id: `${level}-q${idx + 1}-${q.conceptId}`,
            level,
            questionNumber: idx + 1,
          }));
          return { questions: normalized, generationSource: raw.provider };
        }
      } catch {
        // Fall back cleanly to syllabus-synthesized questions when Ollama is offline or malformed
      }
    }

    const synthesized: GeneratedThreeLevelQuestion[] = Array.from({ length: 10 }, (_, idx) => {
      const topic = topics[idx % topics.length]!;
      const qType =
        desiredTypes[idx] ?? THREE_LEVEL_QUESTION_TYPES[idx % THREE_LEVEL_QUESTION_TYPES.length]!;
      return synthesizeContextQuestion(syllabus, topic, level, idx + 1, qType, additionalKnowledge);
    });

    return { questions: synthesized, generationSource: 'syllabus-synthesized' };
  }

  async startOrResume(
    userId: string,
    input: StartThreeLevelAssessmentInput,
  ): Promise<PublicThreeLevelAssessmentSession> {
    const syllabus = findCsSyllabusById(input.specializationId);
    if (!syllabus) {
      throw new HttpError(404, 'Computer Science specialization not found');
    }

    if (!input.forceNew) {
      const existing = await this.repo.findLatestByUserAndSpecialization(
        userId,
        syllabus.specializationId,
      );
      if (existing && existing.status !== 'completed') {
        return toPublicThreeLevelSession(existing);
      }
    }

    const easyGen = await this.generateLevelQuestions(
      syllabus,
      input.selectedConceptIds,
      input.additionalKnowledge,
      'easy',
    );

    const session = await this.repo.create({
      userId,
      domainId: syllabus.streamId,
      specializationId: syllabus.specializationId,
      specializationName: syllabus.name,
      selectedConceptIds: input.selectedConceptIds,
      additionalKnowledge: input.additionalKnowledge,
      weeklyHours: input.weeklyHours,
      status: 'easy_in_progress',
      currentLevel: 'easy',
      currentQuestionIndex: 0,
      levels: {
        easy: {
          questions: easyGen.questions,
          answers: {},
          generationSource: easyGen.generationSource,
        },
        medium: {
          questions: [],
          answers: {},
          generationSource: 'syllabus-synthesized',
        },
        difficult: {
          questions: [],
          answers: {},
          generationSource: 'syllabus-synthesized',
        },
      },
    });

    return toPublicThreeLevelSession(session);
  }

  async getActiveForSpecialization(
    userId: string,
    specializationId: string,
  ): Promise<PublicThreeLevelAssessmentSession | null> {
    const session = await this.repo.findLatestByUserAndSpecialization(userId, specializationId);
    return session ? toPublicThreeLevelSession(session) : null;
  }

  async getKnowledgeProfile(userId: string): Promise<PublicThreeLevelAssessmentSession | null> {
    const session = await this.repo.findLatestCompletedByUser(userId);
    return session ? toPublicThreeLevelSession(session) : null;
  }

  async saveAnswers(
    userId: string,
    sessionId: string,
    level: ThreeLevelDifficulty,
    currentQuestionIndex: number,
    answers: Record<string, ThreeLevelAnswer>,
  ): Promise<PublicThreeLevelAssessmentSession> {
    const session = await this.repo.findById(sessionId);
    if (!session) throw new HttpError(404, 'Assessment session not found');
    if (session.userId !== userId) throw new HttpError(403, 'Forbidden');

    if (session.currentLevel !== level || session.status !== `${level}_in_progress`) {
      throw new HttpError(409, `Level ${level} is not currently active for editing`);
    }

    session.levels[level].answers = {
      ...session.levels[level].answers,
      ...answers,
    };
    session.currentQuestionIndex = currentQuestionIndex;

    const updated = await this.repo.update(session);
    return toPublicThreeLevelSession(updated);
  }

  private async evaluateQuestion(
    question: GeneratedThreeLevelQuestion,
    answer: ThreeLevelAnswer | undefined,
  ): Promise<QuestionEvaluationResult> {
    if (question.type === 'mcq' || question.type === 'multi_select') {
      const selected = [...(answer?.selectedOptionIds ?? [])].sort();
      if (selected.length === 0) {
        return {
          questionId: question.id,
          conceptId: question.conceptId,
          conceptName: question.conceptName,
          score: 0,
          maxScore: 1,
          isCorrect: false,
          evaluationMethod: 'deterministic',
          feedback: 'No option selected (insufficient evidence).',
          insufficientEvidence: true,
        };
      }
      const expected = [...(question.correctOptionIds ?? [])].sort();
      const isCorrect =
        selected.length === expected.length && selected.every((v, idx) => v === expected[idx]);
      return {
        questionId: question.id,
        conceptId: question.conceptId,
        conceptName: question.conceptName,
        score: isCorrect ? 1 : 0,
        maxScore: 1,
        isCorrect,
        evaluationMethod: 'deterministic',
        feedback: isCorrect ? 'Correct.' : `Incorrect. ${question.explanation}`,
        insufficientEvidence: false,
      };
    }

    if (question.type === 'fill_blank') {
      const text = (answer?.textAnswer ?? '').trim();
      if (!text) {
        return {
          questionId: question.id,
          conceptId: question.conceptId,
          conceptName: question.conceptName,
          score: 0,
          maxScore: 1,
          isCorrect: false,
          evaluationMethod: 'deterministic',
          feedback: 'Blank response (insufficient evidence).',
          insufficientEvidence: true,
        };
      }
      const expected = (question.expectedAnswer ?? '').trim().toLowerCase();
      const normalized = text.toLowerCase();
      const isCorrect =
        expected.length > 0 && (normalized === expected || normalized.includes(expected));
      return {
        questionId: question.id,
        conceptId: question.conceptId,
        conceptName: question.conceptName,
        score: isCorrect ? 1 : 0,
        maxScore: 1,
        isCorrect,
        evaluationMethod: 'deterministic',
        feedback: isCorrect
          ? 'Correct.'
          : `Expected "${question.expectedAnswer}". ${question.explanation}`,
        insufficientEvidence: false,
      };
    }

    // Open-ended: short_answer, practical_scenario, technical_problem -> Gemma rubric evaluation
    const responseText = (answer?.textAnswer ?? '').trim();
    if (!responseText) {
      return {
        questionId: question.id,
        conceptId: question.conceptId,
        conceptName: question.conceptName,
        score: 0,
        maxScore: 1,
        isCorrect: false,
        evaluationMethod: 'gemma_rubric',
        feedback: 'No written explanation provided (insufficient evidence).',
        insufficientEvidence: true,
      };
    }

    if (this.aiAdapter.isConfigured()) {
      try {
        const raw = await this.aiAdapter.generate({
          task: 'grading_rubric',
          systemPrompt: [
            'You are FOCUSLY Assessment Grader.',
            'Evaluate conceptual understanding, technical accuracy, logical reasoning, practical application, and problem-solving ability.',
            'CRITICAL: Do NOT award full marks (1.0) merely because keywords appear; require coherent reasoning and accurate technical explanation.',
            'Return strict JSON: {"score": number between 0 and 1, "feedback": string, "reasoningDemonstrated": boolean}.',
          ].join(' '),
          userPrompt: JSON.stringify({
            questionPrompt: question.prompt,
            rubric: question.evaluationRubric ?? question.explanation,
            studentAnswer: responseText,
          }),
          timeoutMs: 15000,
          maxTokens: 350,
        });
        const parsed = gemmaRubricGradeSchema.safeParse(JSON.parse(raw.rawText));
        if (parsed.success) {
          const score = parsed.data.reasoningDemonstrated
            ? Number(parsed.data.score.toFixed(2))
            : Math.min(0.4, Number(parsed.data.score.toFixed(2)));
          return {
            questionId: question.id,
            conceptId: question.conceptId,
            conceptName: question.conceptName,
            score,
            maxScore: 1,
            isCorrect: score >= 0.7,
            evaluationMethod: 'gemma_rubric',
            feedback: parsed.data.feedback,
            insufficientEvidence: false,
          };
        }
      } catch {
        // Fall through to deterministic multi-criteria fallback when Ollama is unavailable
      }
    }

    // Conservative multi-criteria fallback: never awards full marks for short keyword-only strings
    const words = responseText.split(/\s+/).filter(Boolean);
    const hasReasoningConnector =
      /\b(because|therefore|so that|which|prevent|ensure|verify|trade-off|tradeoff|since)\b/i.test(
        responseText,
      );
    let fallbackScore = 0.25;
    if (words.length >= 12 && hasReasoningConnector) {
      fallbackScore = 1;
    } else if (words.length >= 8) {
      fallbackScore = 0.6;
    }
    return {
      questionId: question.id,
      conceptId: question.conceptId,
      conceptName: question.conceptName,
      score: fallbackScore,
      maxScore: 1,
      isCorrect: fallbackScore >= 0.7,
      evaluationMethod: 'gemma_rubric',
      feedback:
        fallbackScore >= 0.7
          ? 'Demonstrates reasoning, technical explanation, and practical application.'
          : 'Partial explanation — include clear technical reasoning and verification steps rather than brief keywords.',
      insufficientEvidence: false,
    };
  }

  async completeLevel(
    userId: string,
    sessionId: string,
    level: ThreeLevelDifficulty,
    submittedAnswers?: Record<string, ThreeLevelAnswer>,
  ): Promise<PublicThreeLevelAssessmentSession> {
    const session = await this.repo.findById(sessionId);
    if (!session) throw new HttpError(404, 'Assessment session not found');
    if (session.userId !== userId) throw new HttpError(403, 'Forbidden');

    if (session.currentLevel !== level || session.status !== `${level}_in_progress`) {
      throw new HttpError(
        409,
        `Cannot complete level "${level}" while session status is "${session.status}". Levels must be completed sequentially.`,
      );
    }

    const levelState = session.levels[level];
    if (levelState.evaluation) {
      throw new HttpError(409, `Level "${level}" has already been evaluated.`);
    }

    if (submittedAnswers) {
      levelState.answers = { ...levelState.answers, ...submittedAnswers };
    }

    // Require all 10 questions in the level to have a recorded answer before level completion
    for (const q of levelState.questions) {
      const ans = levelState.answers[q.id];
      const hasOption = (ans?.selectedOptionIds?.length ?? 0) > 0;
      const hasText = Boolean(ans?.textAnswer && ans.textAnswer.trim().length > 0);
      if (!hasOption && !hasText) {
        throw new HttpError(
          400,
          `Please answer Question ${q.questionNumber} of 10 before completing this level.`,
        );
      }
    }

    const questionResults: QuestionEvaluationResult[] = [];
    for (const q of levelState.questions) {
      const res = await this.evaluateQuestion(q, levelState.answers[q.id]);
      questionResults.push(res);
    }

    const levelScore = Number(questionResults.reduce((acc, r) => acc + r.score, 0).toFixed(2));

    const evaluation: LevelEvaluationSummary = {
      level,
      score: levelScore,
      maxScore: 10,
      evaluatedAt: new Date().toISOString(),
      questionResults,
    };
    levelState.evaluation = evaluation;

    const syllabus = findCsSyllabusById(session.specializationId);
    if (!syllabus) throw new HttpError(404, 'Specialization syllabus not found');

    if (level === 'easy') {
      session.status = 'easy_completed';
      if (session.levels.medium.questions.length === 0) {
        const med = await this.generateLevelQuestions(
          syllabus,
          session.selectedConceptIds,
          session.additionalKnowledge,
          'medium',
        );
        session.levels.medium = {
          questions: med.questions,
          answers: {},
          generationSource: med.generationSource,
        };
      }
    } else if (level === 'medium') {
      session.status = 'medium_completed';
      if (session.levels.difficult.questions.length === 0) {
        const diff = await this.generateLevelQuestions(
          syllabus,
          session.selectedConceptIds,
          session.additionalKnowledge,
          'difficult',
        );
        session.levels.difficult = {
          questions: diff.questions,
          answers: {},
          generationSource: diff.generationSource,
        };
      }
    } else {
      // Difficult completed -> build final report, update profile & mastery, generate personalized roadmap
      await this.finalizeAssessmentAndRoadmap(session, syllabus);
    }

    const updated = await this.repo.update(session);
    return toPublicThreeLevelSession(updated);
  }

  async continueToNextLevel(
    userId: string,
    sessionId: string,
  ): Promise<PublicThreeLevelAssessmentSession> {
    const session = await this.repo.findById(sessionId);
    if (!session) throw new HttpError(404, 'Assessment session not found');
    if (session.userId !== userId) throw new HttpError(403, 'Forbidden');

    if (session.status === 'easy_completed') {
      session.status = 'medium_in_progress';
      session.currentLevel = 'medium';
      session.currentQuestionIndex = 0;
    } else if (session.status === 'medium_completed') {
      session.status = 'difficult_in_progress';
      session.currentLevel = 'difficult';
      session.currentQuestionIndex = 0;
    } else {
      throw new HttpError(409, `Cannot continue from status "${session.status}"`);
    }

    const updated = await this.repo.update(session);
    return toPublicThreeLevelSession(updated);
  }

  private async finalizeAssessmentAndRoadmap(
    session: ThreeLevelAssessmentSession,
    syllabus: SpecializationSyllabus,
  ): Promise<void> {
    const easyScore = session.levels.easy.evaluation?.score ?? 0;
    const mediumScore = session.levels.medium.evaluation?.score ?? 0;
    const difficultScore = session.levels.difficult.evaluation?.score ?? 0;
    const totalScore = Number((easyScore + mediumScore + difficultScore).toFixed(2));

    const allResults = [
      ...(session.levels.easy.evaluation?.questionResults ?? []),
      ...(session.levels.medium.evaluation?.questionResults ?? []),
      ...(session.levels.difficult.evaluation?.questionResults ?? []),
    ];

    const allTopics = syllabus.levels.flatMap((l) => l.topics);
    const byConcept = new Map<string, QuestionEvaluationResult[]>();
    for (const res of allResults) {
      const list = byConcept.get(res.conceptId) ?? [];
      list.push(res);
      byConcept.set(res.conceptId, list);
    }

    const understoodConcepts: ConceptPerformanceItem[] = [];
    const partialConcepts: ConceptPerformanceItem[] = [];
    const needsImprovementConcepts: ConceptPerformanceItem[] = [];
    const insufficientEvidenceConcepts: ConceptPerformanceItem[] = [];

    for (const topic of allTopics) {
      const results = byConcept.get(topic.conceptId) ?? [];
      const attempted = results.filter((r) => !r.insufficientEvidence);
      if (attempted.length === 0) {
        insufficientEvidenceConcepts.push({
          conceptId: topic.conceptId,
          conceptName: topic.title,
          topicId: topic.id,
          scorePercentage: 0,
          status: 'insufficient_evidence',
        });
        continue;
      }

      const avgPct = Math.round(
        (attempted.reduce((acc, r) => acc + r.score / r.maxScore, 0) / attempted.length) * 100,
      );

      if (avgPct >= 75) {
        understoodConcepts.push({
          conceptId: topic.conceptId,
          conceptName: topic.title,
          topicId: topic.id,
          scorePercentage: avgPct,
          status: 'understood',
        });
      } else if (avgPct >= 40) {
        partialConcepts.push({
          conceptId: topic.conceptId,
          conceptName: topic.title,
          topicId: topic.id,
          scorePercentage: avgPct,
          status: 'partial',
        });
      } else {
        needsImprovementConcepts.push({
          conceptId: topic.conceptId,
          conceptName: topic.title,
          topicId: topic.id,
          scorePercentage: avgPct,
          status: 'needs_improvement',
        });
      }

      if (this.masteryService) {
        await this.masteryService.recordScoredEvidence(
          session.userId,
          topic.conceptId,
          topic.title,
          {
            sourceType: 'diagnostic_assessment',
            sourceId: `${session.id}:${topic.id}`,
            summary: `3-level diagnostic (${avgPct}%)`,
            score: avgPct,
            maxScore: 100,
            recordedAt: new Date().toISOString(),
          },
        );
      }
    }

    const masteredTopicIds = new Set(understoodConcepts.map((c) => c.topicId));
    const partialTopicIds = new Set(partialConcepts.map((c) => c.topicId));

    // Recommended starting point: first non-mastered topic whose prerequisites are mastered
    const startingTopic =
      allTopics.find(
        (t) =>
          !masteredTopicIds.has(t.id) && t.prerequisites.every((pid) => masteredTopicIds.has(pid)),
      ) ??
      allTopics.find((t) => !masteredTopicIds.has(t.id)) ??
      allTopics[0]!;

    const finalReport: ThreeLevelFinalReport = {
      easyScore,
      mediumScore,
      difficultScore,
      totalScore,
      maxScore: 30,
      understoodConcepts,
      partialConcepts,
      needsImprovementConcepts,
      insufficientEvidenceConcepts,
      strengths:
        understoodConcepts.length > 0
          ? understoodConcepts.map((c) => `${c.conceptName} (${c.scorePercentage}%)`)
          : ['Ready to build core foundations step by step.'],
      knowledgeGaps: [
        ...needsImprovementConcepts.map((c) => `${c.conceptName} (${c.scorePercentage}%)`),
        ...partialConcepts.map((c) => `${c.conceptName} — partial (${c.scorePercentage}%)`),
      ],
      recommendedStartingTopicId: startingTopic.id,
      recommendedStartingTopicTitle: startingTopic.title,
    };

    session.finalReport = finalReport;
    session.status = 'completed';

    if (this.profileRepo) {
      const existing = await this.profileRepo.findByUserId(session.userId);
      const payload = learnerProfileInputSchema.parse({
        locale: existing?.locale ?? 'en',
        timezone: existing?.timezone ?? 'UTC',
        preferredLanguage: existing?.preferredLanguage ?? 'en',
        educationLevel: existing?.educationLevel ?? 'undergraduate',
        standaloneMode: false,
        streamId: syllabus.streamId,
        specializationId: syllabus.specializationId,
        careerPathId: existing?.careerPathId ?? null,
        careerPurpose: existing?.careerPurpose || syllabus.careerOpportunities[0] || '',
        weeklyHoursTarget: session.weeklyHours,
        accessibility: existing?.accessibility ?? {},
        onboardingCompleted: true,
      });
      await this.profileRepo.upsertByUserId(session.userId, payload);
    }

    if (this.roadmapRepo) {
      const prior = (await this.roadmapRepo.listByUser(session.userId)).find(
        (r) => r.courseId === syllabus.specializationId,
      );
      const now = new Date();
      let cumulativeHours = 0;

      const items: RoadmapItem[] = allTopics.map((topic) => {
        const isMastered = masteredTopicIds.has(topic.id);
        const isPartial = partialTopicIds.has(topic.id);
        const estHours = isMastered
          ? Math.max(1, Math.round(topic.estimatedHours * 0.2))
          : isPartial
            ? Math.max(2, Math.round(topic.estimatedHours * 0.6))
            : topic.estimatedHours;
        cumulativeHours += estHours;
        const daysOffset = Math.ceil((cumulativeHours / session.weeklyHours) * 7);

        return {
          id: `item-${topic.id}`,
          title: topic.title,
          kind: 'concept',
          conceptId: topic.conceptId,
          prerequisiteIds: topic.prerequisites.map((p) => `item-${p}`),
          estimatedHours: estHours,
          dueDate: new Date(now.getTime() + daysOffset * 86400000).toISOString(),
          status: isMastered ? 'completed' : isPartial ? 'in_progress' : 'pending',
          rationale: isMastered
            ? 'Demonstrated strong mastery in 3-level diagnostic; fast-tracked.'
            : isPartial
              ? 'Partially understood in 3-level diagnostic; targeted practice scheduled.'
              : 'Scheduled from fundamentals while respecting prerequisite order.',
        };
      });

      const savedRoadmap = await this.roadmapRepo.save({
        userId: session.userId,
        courseId: syllabus.specializationId,
        goal: `Personalized ${syllabus.name} Roadmap (3-Level Diagnostic)`,
        weeklyHours: session.weeklyHours,
        version: prior ? prior.version + 1 : 1,
        items,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });
      session.generatedRoadmapId = savedRoadmap.id;
    }
  }
}
