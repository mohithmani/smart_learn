import type { MasteryEvidence, MasteryRecord, MasteryTrend } from '@focusly/shared';
import { HttpError } from '../auth/auth.service.js';
import type { MasteryRepository } from './mastery.repository.js';

function buildRecommendationReason(
  score: number,
  confidence: number,
  evidenceCount: number,
  latestSource: string,
): string {
  const confPct = Math.round(confidence * 100);
  if (score >= 75) {
    return `Mastery at ${score}% (${confPct}% confidence) based on ${evidenceCount} scored ${latestSource} item(s). Recommended: advance to dependent concepts or applied projects.`;
  }
  if (score >= 40) {
    return `Mastery at ${score}% (${confPct}% confidence) based on ${evidenceCount} scored ${latestSource} item(s). Recommended: complete targeted practice to strengthen this concept.`;
  }
  return `Mastery at ${score}% (${confPct}% confidence) based on ${evidenceCount} scored ${latestSource} item(s). Recommended: revisit foundational lesson explanations before advancing.`;
}

export class MasteryService {
  constructor(private readonly repo: MasteryRepository) {}

  async listForLearner(learnerId: string): Promise<MasteryRecord[]> {
    return this.repo.listByLearner(learnerId);
  }

  async recordScoredEvidence(
    learnerId: string,
    conceptId: string,
    conceptName: string,
    evidence: MasteryEvidence,
  ): Promise<MasteryRecord> {
    const existing = await this.repo.findByLearnerAndConcept(learnerId, conceptId);
    const newPercentage = Math.round((evidence.score / evidence.maxScore) * 100);

    if (!existing) {
      const confidence = 0.6;
      return this.repo.upsert({
        learnerId,
        conceptId,
        conceptName,
        masteryScore: newPercentage,
        confidence,
        trend: 'initial',
        lastAssessedAt: evidence.recordedAt,
        evidence: [evidence],
        recommendationReason: buildRecommendationReason(
          newPercentage,
          confidence,
          1,
          evidence.sourceType,
        ),
        reassessmentRequested: false,
        history: [
          {
            masteryScore: newPercentage,
            confidence,
            sourceId: evidence.sourceId,
            recordedAt: evidence.recordedAt,
          },
        ],
      });
    }

    // Exponential moving blend favoring recent scored evidence while preserving prior context
    const blendedScore = Math.round(existing.masteryScore * 0.4 + newPercentage * 0.6);
    const delta = blendedScore - existing.masteryScore;
    const trend: MasteryTrend = delta > 5 ? 'improving' : delta < -5 ? 'declining' : 'stable';
    const nextEvidence = [evidence, ...existing.evidence].slice(0, 20);
    const confidence = Math.min(0.95, Number((existing.confidence + 0.1).toFixed(2)));
    const nextHistory = [
      ...existing.history,
      {
        masteryScore: blendedScore,
        confidence,
        sourceId: evidence.sourceId,
        recordedAt: evidence.recordedAt,
      },
    ].slice(-20);

    return this.repo.upsert({
      ...existing,
      masteryScore: blendedScore,
      confidence,
      trend,
      lastAssessedAt: evidence.recordedAt,
      evidence: nextEvidence,
      recommendationReason: buildRecommendationReason(
        blendedScore,
        confidence,
        nextEvidence.length,
        evidence.sourceType,
      ),
      reassessmentRequested: false,
      reassessmentReason: undefined,
      history: nextHistory,
    });
  }

  async requestReassessment(
    learnerId: string,
    conceptId: string,
    reason: string,
  ): Promise<MasteryRecord> {
    const existing = await this.repo.findByLearnerAndConcept(learnerId, conceptId);
    if (!existing) {
      throw new HttpError(404, 'Mastery record not found for this concept');
    }

    return this.repo.upsert({
      ...existing,
      reassessmentRequested: true,
      reassessmentReason: reason,
    });
  }
}
