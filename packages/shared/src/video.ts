import { z } from 'zod';

export const TRANSCRIPT_PROVENANCE = [
  'none',
  'creator_provided',
  'authorized_captions',
  'licensed',
] as const;
export type TranscriptProvenance = (typeof TRANSCRIPT_PROVENANCE)[number];

export const videoSearchQuerySchema = z.object({
  q: z.string().trim().min(2).optional(),
  courseId: z.string().trim().optional(),
});

export const analyzeVideoQuestionSchema = z.object({
  timestampSeconds: z.coerce.number().min(0).default(0),
  question: z.string().trim().min(2, 'Please enter a question').max(1000),
  learnerNotes: z.string().trim().max(2000).optional(),
});

export const VIDEO_TUTOR_MODES = [
  'standard',
  'simpler',
  'real_world',
  'explain_current_moment',
] as const;
export type VideoTutorMode = (typeof VIDEO_TUTOR_MODES)[number];

export const videoTutorAskSchema = z.object({
  timestampSeconds: z.coerce.number().min(0).default(0),
  question: z.string().trim().min(1, 'Please enter a question').max(1000),
  mode: z.enum(VIDEO_TUTOR_MODES).default('standard'),
  selectedTopicTitle: z.string().trim().max(200).optional(),
  learnerNotes: z.string().trim().max(2000).optional(),
});

export const saveVideoProgressSchema = z.object({
  lastTimestampSeconds: z.coerce.number().min(0).optional(),
  durationSeconds: z.coerce.number().min(0).optional(),
  completedTopicIds: z.array(z.string().trim().min(1).max(100)).optional(),
});

export const analyzeVideoUrlSchema = z.object({
  youtubeUrl: z.string().trim().min(5, 'Please enter a valid YouTube URL').max(500),
  permittedMediaPath: z.string().trim().max(400).optional(),
});

export interface VideoRecord {
  videoId: string;
  title: string;
  channelTitle: string;
  durationLabel: string;
  attribution: string;
  relevanceRationale: string;
  courseId: string | null;
  transcriptProvenance: TranscriptProvenance;
  authorizedTranscriptSegments?: Array<{
    startSeconds: number;
    endSeconds: number;
    text: string;
  }>;
}

export interface VideoAnalyzeResponse {
  videoId: string;
  timestampSeconds: number;
  transcriptUsed: boolean;
  transcriptProvenance: TranscriptProvenance;
  answer: string;
  citations: Array<{ title: string; timestampLabel: string }>;
  notice: string;
}

export interface VideoTopicTimestamp {
  id: string;
  title: string;
  startSeconds: number;
  endSeconds?: number;
  timestampLabel: string;
  description: string;
}

export interface VideoDefinitionItem {
  term: string;
  definition: string;
}

export interface VideoVisualObservation {
  timestampSeconds: number;
  timestampLabel: string;
  observation: string;
}

export interface VideoProcessingStep {
  step: string;
  status: 'completed' | 'skipped' | 'unavailable' | 'failed';
  detail: string;
}

export interface VideoAnalysisSummary {
  videoId: string;
  title: string;
  channelTitle: string;
  transcriptAvailable: boolean;
  transcriptProvenance: TranscriptProvenance;
  summary: string | null;
  overview?: string | null;
  topics: VideoTopicTimestamp[];
  importantConcepts?: string[];
  keyExplanations?: string[];
  examplesDiscussed?: string[];
  finalTakeaways?: string[];
  definitions: VideoDefinitionItem[];
  keyLearningPoints: string[];
  visualObservations?: VideoVisualObservation[];
  processingSteps?: VideoProcessingStep[];
  cached: boolean;
  analyzedAt: string;
  notice?: string;
}

export interface VideoTutorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestampSeconds: number;
  timestampLabel: string;
  mode?: VideoTutorMode;
  selectedTopicTitle?: string;
  createdAt: string;
}

export interface VideoLearningProgress {
  userId: string;
  videoId: string;
  lastTimestampSeconds: number;
  durationSeconds: number;
  completedTopicIds: string[];
  chatHistory: VideoTutorChatMessage[];
  updatedAt: string;
}

export type VideoSearchQuery = z.infer<typeof videoSearchQuerySchema>;
export type AnalyzeVideoQuestionInput = z.infer<typeof analyzeVideoQuestionSchema>;
export type VideoTutorAskInput = z.infer<typeof videoTutorAskSchema>;
export type SaveVideoProgressInput = z.infer<typeof saveVideoProgressSchema>;
export type AnalyzeVideoUrlInput = z.infer<typeof analyzeVideoUrlSchema>;
