import { z } from 'zod';

export const whiteboardElementSchema = z.discriminatedUnion('kind', [
  z.object({
    id: z.string().min(1),
    kind: z.literal('rect'),
    x: z.number(),
    y: z.number(),
    width: z.number().positive(),
    height: z.number().positive(),
    label: z.string().max(120).optional(),
    fill: z.string().max(32).default('#eff6ff'),
    stroke: z.string().max(32).default('#1d4ed8'),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal('circle'),
    cx: z.number(),
    cy: z.number(),
    r: z.number().positive(),
    label: z.string().max(120).optional(),
    fill: z.string().max(32).default('#f0fdfa'),
    stroke: z.string().max(32).default('#0f766e'),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal('arrow'),
    x1: z.number(),
    y1: z.number(),
    x2: z.number(),
    y2: z.number(),
    label: z.string().max(120).optional(),
    stroke: z.string().max(32).default('#334155'),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal('text'),
    x: z.number(),
    y: z.number(),
    content: z.string().min(1).max(300),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal('equation'),
    x: z.number(),
    y: z.number(),
    expression: z.string().min(1).max(200),
  }),
]);

export const whiteboardSceneSchema = z.object({
  title: z.string().trim().min(1).max(160),
  width: z.number().int().min(200).max(1600).default(720),
  height: z.number().int().min(150).max(1000).default(360),
  elements: z.array(whiteboardElementSchema).max(100),
});

export const lessonAnnotationSchema = z.object({
  note: z.string().trim().min(1).max(1000),
  checkpointId: z.string().optional(),
});

export const startLessonSessionSchema = z.object({
  courseId: z.string().min(1).default('course-ts-fullstack'),
  concepts: z.array(z.string().trim().min(1)).optional(),
});

export interface LessonCheckpoint {
  id: string;
  prompt: string;
  completed: boolean;
}

export interface WhiteboardSnapshot {
  id: string;
  label: string;
  scene: z.infer<typeof whiteboardSceneSchema>;
  savedAt: string;
}

export interface LessonAnnotation {
  id: string;
  note: string;
  createdAt: string;
}

export interface LessonSession {
  id: string;
  userId: string;
  lessonId: string;
  courseId: string;
  title: string;
  concepts?: string[];
  objectives: string[];
  explanation: string;
  examples: Array<{ title: string; snippet: string }>;
  checkpoints: LessonCheckpoint[];
  recap: string;
  whiteboard: z.infer<typeof whiteboardSceneSchema>;
  snapshots: WhiteboardSnapshot[];
  annotations: LessonAnnotation[];
  status: 'active' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export type WhiteboardElement = z.infer<typeof whiteboardElementSchema>;
export type WhiteboardScene = z.infer<typeof whiteboardSceneSchema>;
export type LessonAnnotationInput = z.infer<typeof lessonAnnotationSchema>;
