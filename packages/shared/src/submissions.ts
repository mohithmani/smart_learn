import { z } from 'zod';

export const SUBMISSION_MODES = [
  'topic_quiz',
  'spaced_practice',
  'cumulative_assessment',
  'practical_project',
  'coding_task',
] as const;
export type SubmissionMode = (typeof SUBMISSION_MODES)[number];

export const createSubmissionSchema = z.object({
  projectId: z.string().min(1),
  mode: z.enum(SUBMISSION_MODES).default('practical_project'),
  content: z.string().trim().min(10, 'Submission content must be at least 10 characters').max(8000),
  attachmentUploadId: z.string().optional(),
});

export const appealSubmissionSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a reason for your appeal').max(500),
});

export const reviewSubmissionSchema = z.object({
  adjustedScore: z.coerce.number().min(0),
  reviewerFeedback: z.string().trim().min(5).max(1000),
  resolution: z.enum(['upheld', 'adjusted']),
});

export interface ProjectDefinition {
  id: string;
  courseId: string;
  conceptId: string;
  conceptName: string;
  title: string;
  mode: SubmissionMode;
  description: string;
  maxScore: number;
  rubricCriteria: Array<{
    id: string;
    label: string;
    keywords: string[];
    maxPoints: number;
  }>;
}

export interface SubmissionRecord {
  id: string;
  userId: string;
  projectId: string;
  courseId: string;
  conceptId: string;
  mode: SubmissionMode;
  content: string;
  score: number;
  maxScore: number;
  status: 'evaluated' | 'appeal_requested' | 'reviewed';
  feedback: string;
  evidence: string;
  appealReason?: string;
  reviewerId?: string;
  submittedAt: string;
  evaluatedAt: string;
}

export interface ProgressSummary {
  userId: string;
  masteredConcepts: number;
  totalTrackedConcepts: number;
  averageMastery: number;
  completedSubmissions: number;
  spacedPracticeDue: Array<{
    conceptId: string;
    conceptName: string;
    masteryScore: number;
    reason: string;
  }>;
}

export type CreateSubmissionInput = z.infer<typeof createSubmissionSchema>;
export type AppealSubmissionInput = z.infer<typeof appealSubmissionSchema>;
export type ReviewSubmissionInput = z.infer<typeof reviewSubmissionSchema>;
