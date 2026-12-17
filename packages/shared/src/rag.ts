import { z } from 'zod';

export const resourceSourceSchema = z.object({
  title: z.string().trim().min(2).max(200),
  url: z.string().url(),
  publisher: z.string().trim().min(2).max(160),
  retrievedAt: z.string().default(() => new Date().toISOString()),
  excerpt: z.string().trim().min(10).max(4000),
  courseId: z.string().trim().optional().nullable(),
  conceptId: z.string().trim().optional().nullable(),
  approved: z.boolean().default(true),
});

export const resourceSearchQuerySchema = z.object({
  q: z.string().trim().min(2),
  courseId: z.string().trim().optional(),
  allowExternalCloud: z.coerce.boolean().default(false),
});

export interface RagResourceRecord {
  id: string;
  title: string;
  url: string;
  publisher: string;
  retrievedAt: string;
  excerpt: string;
  courseId: string | null;
  conceptId: string | null;
  approved: boolean;
  embedding?: number[];
}

export interface RetrievedPassage {
  resourceId: string;
  title: string;
  url: string;
  publisher: string;
  retrievedAt: string;
  excerpt: string;
  score: number;
}

export type ResourceSourceInput = z.infer<typeof resourceSourceSchema>;
