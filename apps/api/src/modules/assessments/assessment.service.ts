import type {
  AssessmentAttempt,
  DiagnosticAssessment,
  PublicAssessmentQuestion,
  QuestionEvaluation,
  SubmitAttemptInput,
} from '@focusly/shared';
import { HttpError } from '../auth/auth.service.js';
import type { MasteryService } from '../mastery/mastery.service.js';
import type { AssessmentRepository, StoredQuestion } from './assessment.repository.js';

function toPublicQuestion(q: StoredQuestion): PublicAssessmentQuestion {
  return {
    id: q.id,
    courseId: q.courseId,
    conceptId: q.conceptId,
    conceptName: q.conceptName,
    version: q.version,
    difficulty: q.difficulty,
    type: q.type,
    prompt: q.prompt,
    options: q.options,
    rubricSummary: q.rubric?.criteria.map((c) => ({
      id: c.id,
      label: c.label,
      maxPoints: c.maxPoints,
    })),
    maxPoints: q.type === 'mcq' ? 1 : (q.rubric?.maxPoints ?? 1),
  };
}

export class AssessmentService {
  constructor(
    private readonly repo: AssessmentRepository,
    private readonly masteryService?: MasteryService,
  ) {}

  async startDiagnostic(userId: string, courseId: string): Promise<DiagnosticAssessment> {
    const bank = await this.repo.listQuestionsByCourse(courseId);
    if (bank.length === 0) {
      throw new HttpError(404, 'No diagnostic question bank found for this course');
    }

    // Order easy -> medium -> difficult for adaptive diagnostic progression
    const order = { easy: 0, medium: 1, difficult: 2 } as const;
    const ordered = [...bank].sort((a, b) => order[a.difficulty] - order[b.difficulty]);
    const assessment = await this.repo.createAssessment(
      userId,
      courseId,
      ordered.map((q) => q.id),
    );

    return {
      id: assessment.id,
      userId: assessment.userId,
      courseId: assessment.courseId,
      assessmentVersion: assessment.assessmentVersion,
      status: assessment.status,
      questions: ordered.map(toPublicQuestion),
      createdAt: assessment.createdAt,
    };
  }

  async getAssessment(userId: string, assessmentId: string): Promise<DiagnosticAssessment> {
    const assessment = await this.repo.findAssessmentById(assessmentId);
    if (!assessment) {
      throw new HttpError(404, 'Assessment not found');
    }
    if (assessment.userId !== userId) {
      throw new HttpError(403, 'Forbidden: cannot access another learner assessment');
    }

    const questions = await this.repo.findQuestionsByIds(assessment.questionIds);
    return {
      id: assessment.id,
      userId: assessment.userId,
      courseId: assessment.courseId,
      assessmentVersion: assessment.assessmentVersion,
      status: assessment.status,
      questions: questions.map(toPublicQuestion),
      createdAt: assessment.createdAt,
    };
  }

  async submitAttempt(
    userId: string,
    assessmentId: string,
    input: SubmitAttemptInput,
  ): Promise<AssessmentAttempt> {
    const assessment = await this.repo.findAssessmentById(assessmentId);
    if (!assessment) {
      throw new HttpError(404, 'Assessment not found');
    }
    if (assessment.userId !== userId) {
      throw new HttpError(403, 'Forbidden: cannot submit attempt for another learner');
    }

    const questions = await this.repo.findQuestionsByIds(assessment.questionIds);
    const answerMap = new Map(input.answers.map((a) => [a.questionId, a]));

    const evaluations: QuestionEvaluation[] = questions.map((q) => {
      const answer = answerMap.get(q.id);
      if (q.type === 'mcq') {
        const selected = answer?.selectedOptionId ?? '';
        const correct = Boolean(selected && selected === q.correctOptionId);
        return {
          questionId: q.id,
          questionVersion: q.version,
          conceptId: q.conceptId,
          conceptName: q.conceptName,
          difficulty: q.difficulty,
          type: q.type,
          rawAnswer: selected,
          score: correct ? 1 : 0,
          maxScore: 1,
          reviewer: 'deterministic_engine',
          needsHumanReview: false,
          evidence: correct
            ? `Selected option "${selected}" matches deterministic answer key.`
            : `Selected option "${selected || 'none'}" did not match answer key.`,
          feedback: q.explanation,
        };
      }

      // Explicit rubric evaluation for free-text responses (deterministic criteria matching)
      const text = (answer?.textAnswer ?? '').trim();
      const lower = text.toLowerCase();
      const criteria = q.rubric?.criteria ?? [];
      let score = 0;
      const matchedLabels: string[] = [];
      const missedLabels: string[] = [];

      for (const criterion of criteria) {
        const matched = criterion.keywords.some((kw) => lower.includes(kw.toLowerCase()));
        if (matched) {
          score += criterion.maxPoints;
          matchedLabels.push(criterion.label);
        } else {
          missedLabels.push(criterion.label);
        }
      }

      const maxScore = q.rubric?.maxPoints ?? 1;
      const needsHumanReview = text.length > 0 && score < maxScore;

      return {
        questionId: q.id,
        questionVersion: q.version,
        conceptId: q.conceptId,
        conceptName: q.conceptName,
        difficulty: q.difficulty,
        type: q.type,
        rawAnswer: text,
        score,
        maxScore,
        reviewer: 'rubric_engine',
        needsHumanReview,
        evidence:
          matchedLabels.length > 0
            ? `Matched rubric criteria: ${matchedLabels.join('; ')}.`
            : 'No rubric criteria keywords detected in response.',
        feedback:
          missedLabels.length > 0
            ? `${q.explanation} Missing rubric points: ${missedLabels.join('; ')}.`
            : q.explanation,
      };
    });

    const totalScore = evaluations.reduce((sum, e) => sum + e.score, 0);
    const maxScore = evaluations.reduce((sum, e) => sum + e.maxScore, 0);
    const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

    // Aggregate concept-level strengths and gaps
    const conceptMap = new Map<string, { conceptName: string; score: number; maxScore: number }>();
    for (const ev of evaluations) {
      const prev = conceptMap.get(ev.conceptId) ?? {
        conceptName: ev.conceptName,
        score: 0,
        maxScore: 0,
      };
      prev.score += ev.score;
      prev.maxScore += ev.maxScore;
      conceptMap.set(ev.conceptId, prev);
    }

    const conceptBreakdown = Array.from(conceptMap.entries()).map(([conceptId, stats]) => {
      const ratio = stats.maxScore > 0 ? stats.score / stats.maxScore : 0;
      const level: 'strength' | 'developing' | 'gap' =
        ratio >= 0.75 ? 'strength' : ratio >= 0.4 ? 'developing' : 'gap';
      return {
        conceptId,
        conceptName: stats.conceptName,
        score: stats.score,
        maxScore: stats.maxScore,
        level,
      };
    });

    await this.repo.markAssessmentCompleted(assessment.id);
    const savedAttempt = await this.repo.saveAttempt({
      assessmentId: assessment.id,
      userId,
      courseId: assessment.courseId,
      assessmentVersion: assessment.assessmentVersion,
      totalScore,
      maxScore,
      percentage,
      evaluations,
      conceptBreakdown,
      submittedAt: new Date().toISOString(),
    });

    // Update derived mastery records only from scored assessment evidence
    if (this.masteryService) {
      for (const item of conceptBreakdown) {
        await this.masteryService.recordScoredEvidence(userId, item.conceptId, item.conceptName, {
          sourceType: 'diagnostic_assessment',
          sourceId: savedAttempt.id,
          score: item.score,
          maxScore: item.maxScore,
          summary: `Diagnostic assessment (${item.score}/${item.maxScore})`,
          recordedAt: savedAttempt.submittedAt,
        });
      }
    }

    return savedAttempt;
  }
}
