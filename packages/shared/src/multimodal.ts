import { z } from 'zod';

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'audio/webm',
  'audio/wav',
] as const;

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const UPLOAD_PURPOSES = [
  'study_image',
  'document_scan',
  'voice_note',
  'project_submission',
] as const;

export const presignUploadSchema = z.object({
  fileName: z.string().trim().min(1).max(160),
  mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES, {
    errorMap: () => ({ message: 'Unsupported file MIME type' }),
  }),
  sizeBytes: z.coerce
    .number()
    .int()
    .positive()
    .max(MAX_UPLOAD_SIZE_BYTES, 'File exceeds 10 MB maximum size'),
  purpose: z.enum(UPLOAD_PURPOSES).default('study_image'),
});

export const imageAskSchema = z.object({
  uploadId: z.string().min(1),
  mode: z.enum(['vision', 'ocr', 'handwriting']).default('vision'),
  question: z.string().trim().min(2).max(1000),
  consentToAiProcessing: z.boolean(),
});

export const voiceTranscribeSchema = z.object({
  uploadId: z.string().min(1).optional(),
  language: z.string().trim().min(2).max(16).default('en'),
  microphoneConsent: z.boolean(),
});

export const voiceSynthesizeSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  language: z.string().trim().min(2).max(16).default('en'),
});

export interface PresignedUploadRecord {
  uploadId: string;
  userId: string;
  objectKey: string;
  signedUploadUrl: string;
  storageConfigured: boolean;
  mimeType: string;
  sizeBytes: number;
  malwareScanStatus: 'pending_scan' | 'clean' | 'infected';
  retentionDays: number;
  expiresAt: string;
}

export interface ImageAskResponse {
  uploadId: string;
  mode: 'vision' | 'ocr' | 'handwriting';
  provider: string;
  answer: string;
  confidence: 'high' | 'medium' | 'low';
  uncertaintyNotice?: string;
}

export type PresignUploadInput = z.infer<typeof presignUploadSchema>;
export type ImageAskInput = z.infer<typeof imageAskSchema>;
export type VoiceTranscribeInput = z.infer<typeof voiceTranscribeSchema>;
export type VoiceSynthesizeInput = z.infer<typeof voiceSynthesizeSchema>;
