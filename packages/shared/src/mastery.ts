import { z } from 'zod';

export const MASTERY_TRENDS = ['initial', 'improving', 'stable', 'declining'] as const;
export type MasteryTrend = (typeof MASTERY_TRENDS)[number];

export const EVIDENCE_SOURCES = ['diagnostic_assessment', 'practice', 'instructor_review'] as const;
export type EvidenceSourceType = (typeof EVIDENCE_SOURCES)[number];

export const masteryEvidenceSchema = z.object({
  sourceType: z.enum(EVIDENCE_SOURCES),
  sourceId: z.string(),
  score: z.number(),
  maxScore: z.number().positive(),
  summary: z.string(),
  recordedAt: z.string(),
});

export const reassessmentRequestSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a brief reason for reassessment').max(500),
});

export interface MasteryHistoryEntry {
  masteryScore: number;
  confidence: number;
  sourceId: string;
  recordedAt: string;
}

export interface MasteryRecord {
  id: string;
  learnerId: string;
  conceptId: string;
  conceptName: string;
  masteryScore: number;
  confidence: number;
  trend: MasteryTrend;
  lastAssessedAt: string;
  evidence: Array<z.infer<typeof masteryEvidenceSchema>>;
  recommendationReason: string;
  reassessmentRequested: boolean;
  reassessmentReason?: string;
  history: MasteryHistoryEntry[];
}

export type MasteryEvidence = z.infer<typeof masteryEvidenceSchema>;
export type ReassessmentRequestInput = z.infer<typeof reassessmentRequestSchema>;
