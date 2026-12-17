/** Canonical BullMQ queue names for FOCUSLY background processing. */
export const WORKER_QUEUES = {
  VIDEO_INGESTION: 'video-ingestion',
  TRANSCRIPT_PROCESSING: 'transcript-processing',
  EMBEDDINGS: 'embeddings',
  DOCUMENT_OCR: 'document-ocr',
  NOTIFICATIONS: 'notifications',
  PROGRESS_REPORTS: 'progress-reports',
} as const;

export type WorkerQueueName = (typeof WORKER_QUEUES)[keyof typeof WORKER_QUEUES];
