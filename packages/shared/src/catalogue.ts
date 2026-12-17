import { z } from 'zod';

export const PUBLISHING_STATES = ['draft', 'published', 'archived'] as const;
export type PublishingState = (typeof PUBLISHING_STATES)[number];

export const catalogMetadataSchema = z.object({
  region: z.string().trim().min(2).max(64).default('Global'),
  currency: z.string().trim().min(3).max(8).default('USD'),
  source: z.string().trim().min(2).max(160).default('FOCUSLY Initial Seed'),
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
});

export const streamInputSchema = z.object({
  id: z.string().trim().min(2).optional(),
  slug: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(500),
  typicalDuration: z.string().trim().min(2).max(80),
  metadata: catalogMetadataSchema.default({}),
});

export const specializationInputSchema = z.object({
  id: z.string().trim().min(2).optional(),
  streamId: z.string().trim().min(2),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(500),
});

export const careerPathInputSchema = z.object({
  id: z.string().trim().min(2).optional(),
  specializationId: z.string().trim().min(2),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(500),
  qualifications: z.array(z.string().trim().min(1)).default([]),
  skills: z.array(z.string().trim().min(1)).default([]),
  region: z.string().trim().min(2).max(64).default('Global'),
  currency: z.string().trim().min(3).max(8).default('USD'),
  source: z.string().trim().min(2).max(160).default('FOCUSLY Initial Seed'),
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
});

export const conceptSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(2).max(120),
});

export const lessonItemSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(2).max(160),
  durationMinutes: z.coerce.number().int().positive().default(20),
  conceptIds: z.array(z.string()).default([]),
});

export const moduleItemSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(2).max(160),
  lessons: z.array(lessonItemSchema).default([]),
});

export const courseInputSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(10).max(1000),
  streamId: z.string().trim().nullable().default(null),
  specializationId: z.string().trim().nullable().default(null),
  isStandalone: z.boolean().default(true),
  durationHours: z.coerce.number().positive().default(8),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  skills: z.array(z.string().trim().min(1)).default([]),
  qualifications: z.array(z.string().trim().min(1)).default([]),
  prerequisites: z.array(z.string().trim().min(1)).default([]),
  concepts: z.array(conceptSchema).default([]),
  modules: z.array(moduleItemSchema).default([]),
  publishingState: z.enum(PUBLISHING_STATES).default('draft'),
  region: z.string().trim().min(2).max(64).default('Global'),
  currency: z.string().trim().min(3).max(8).default('USD'),
  estimatedCost: z.coerce.number().min(0).default(0),
  source: z.string().trim().min(2).max(160).default('FOCUSLY Curriculum Team'),
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
});

export const courseUpdateSchema = courseInputSchema.partial();

export interface CourseRecord extends z.infer<typeof courseInputSchema> {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface CourseEnrolment {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: string;
  status: 'active' | 'completed';
}

export type StreamInput = z.infer<typeof streamInputSchema>;
export type SpecializationInput = z.infer<typeof specializationInputSchema>;
export type CareerPathInput = z.infer<typeof careerPathInputSchema>;
export type CourseInput = z.infer<typeof courseInputSchema>;
export type CourseUpdateInput = z.infer<typeof courseUpdateSchema>;

/** Progressive 5-level syllabus contracts for Computer Science specializations. */
export const syllabusTopicSchema = z.object({
  id: z.string().min(1),
  conceptId: z.string().min(1),
  title: z.string().min(2),
  description: z.string().min(5),
  prerequisites: z.array(z.string()).default([]),
  skills: z.array(z.string()).min(1),
  tools: z.array(z.string()).min(1),
  practicalExercises: z.array(z.string()).min(1),
  learningObjectives: z.array(z.string()).min(1),
  estimatedHours: z.number().positive(),
});

export type SyllabusTopic = z.infer<typeof syllabusTopicSchema>;

export const syllabusLevelSchema = z.object({
  level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  title: z.string().min(2),
  summary: z.string().min(5),
  estimatedHours: z.number().positive(),
  projectMilestone: z.string().min(5),
  topics: z.array(syllabusTopicSchema).min(1),
});

export type SyllabusLevel = z.infer<typeof syllabusLevelSchema>;

export const specializationSyllabusSchema = z.object({
  specializationId: z.string().min(1),
  streamId: z.string().min(1),
  name: z.string().min(2),
  shortDescription: z.string().min(5),
  importantTechnologies: z.array(z.string()).min(1),
  careerOpportunities: z.array(z.string()).min(1),
  totalEstimatedHours: z.number().positive(),
  levels: z.array(syllabusLevelSchema).length(5),
  capstoneProjects: z.array(z.string()).min(1),
});

export type SpecializationSyllabus = z.infer<typeof specializationSyllabusSchema>;

export const specializationAssessmentLevelSchema = z.enum(['none', 'basic', 'confident']);
export type SpecializationAssessmentLevel = z.infer<typeof specializationAssessmentLevelSchema>;

export const enrollSpecializationSchema = z.object({
  answers: z.record(z.string(), specializationAssessmentLevelSchema).default({}),
  weeklyHours: z.coerce.number().int().min(1).max(80).default(8),
});

export type EnrollSpecializationInput = z.infer<typeof enrollSpecializationSchema>;
