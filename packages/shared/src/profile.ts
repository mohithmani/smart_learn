import { z } from 'zod';

export const EDUCATION_LEVELS = [
  'secondary',
  'high_school',
  'undergraduate',
  'postgraduate',
  'vocational',
  'self_taught',
  'working_professional',
] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export const accessibilityPrefsSchema = z.object({
  captionsEnabled: z.boolean().default(true),
  lowBandwidthMode: z.boolean().default(false),
  highContrast: z.boolean().default(false),
  screenReaderOptimized: z.boolean().default(false),
});

export const resumePersonalInfoSchema = z.object({
  phoneNumber: z.string().trim().max(32).default(''),
  location: z.string().trim().max(120).default(''),
  linkedinUrl: z.string().trim().max(300).default(''),
  githubUrl: z.string().trim().max(300).default(''),
  portfolioUrl: z.string().trim().max(300).default(''),
  photoUrl: z.string().trim().max(500).default(''),
});

export const resumeEducationSchema = z.object({
  institutionName: z.string().trim().max(160).default(''),
  degreeOrCourse: z.string().trim().max(160).default(''),
  academicYear: z.string().trim().max(40).default(''),
  graduationYear: z.string().trim().max(16).default(''),
});

export const resumeSkillsSchema = z.object({
  technical: z.array(z.string().trim().min(1).max(60)).default([]),
  programmingLanguages: z.array(z.string().trim().min(1).max(60)).default([]),
  frameworksAndTechnologies: z.array(z.string().trim().min(1).max(60)).default([]),
  softSkills: z.array(z.string().trim().min(1).max(60)).default([]),
});

export const resumeCertificationSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(160),
  issuer: z.string().trim().min(1).max(120),
  issueDate: z.string().trim().max(40).default(''),
  credentialUrl: z.string().trim().max(300).default(''),
});

export const resumeProjectSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(140),
  description: z.string().trim().min(1).max(1000),
  technologies: z.array(z.string().trim().min(1).max(50)).default([]),
  githubUrl: z.string().trim().max(300).default(''),
  liveDemoUrl: z.string().trim().max(300).default(''),
});

export const resumeCareerPreferencesSchema = z.object({
  targetJobRole: z.string().trim().max(120).default(''),
  preferredCareerDomain: z.string().trim().max(120).default(''),
});

export const resumeDataSchema = z.object({
  personal: resumePersonalInfoSchema.default({}),
  education: resumeEducationSchema.default({}),
  careerObjective: z.string().trim().max(1000).default(''),
  skills: resumeSkillsSchema.default({}),
  certifications: z.array(resumeCertificationSchema).default([]),
  projects: z.array(resumeProjectSchema).default([]),
  careerPreferences: resumeCareerPreferencesSchema.default({}),
});

export const resumeUpdateInputSchema = z.object({
  personal: resumePersonalInfoSchema.partial().optional(),
  education: resumeEducationSchema.partial().optional(),
  careerObjective: z.string().trim().max(1000).optional(),
  skills: resumeSkillsSchema.partial().optional(),
  certifications: z.array(resumeCertificationSchema).optional(),
  projects: z.array(resumeProjectSchema).optional(),
  careerPreferences: resumeCareerPreferencesSchema.partial().optional(),
  // Optional synced LearnerProfile fields editable from Resume sections:
  educationLevel: z.enum(EDUCATION_LEVELS).optional(),
  standaloneMode: z.boolean().optional(),
  streamId: z.string().trim().nullable().optional(),
  specializationId: z.string().trim().nullable().optional(),
  careerPathId: z.string().trim().nullable().optional(),
  careerPurpose: z.string().trim().max(500).optional(),
  weeklyHoursTarget: z.coerce.number().int().min(1).max(80).optional(),
  locale: z.string().trim().min(2).max(16).optional(),
  timezone: z.string().trim().min(2).max(64).optional(),
  preferredLanguage: z.string().trim().min(2).max(32).optional(),
  accessibility: accessibilityPrefsSchema.optional(),
});

export const DEFAULT_RESUME_DATA: ResumeData = resumeDataSchema.parse({});

export const learnerProfileInputSchema = z
  .object({
    locale: z.string().trim().min(2).max(16).default('en'),
    timezone: z.string().trim().min(2).max(64).default('UTC'),
    preferredLanguage: z.string().trim().min(2).max(32).default('en'),
    educationLevel: z.enum(EDUCATION_LEVELS).default('undergraduate'),
    standaloneMode: z.boolean().default(false),
    streamId: z.string().trim().optional().nullable(),
    specializationId: z.string().trim().optional().nullable(),
    careerPathId: z.string().trim().optional().nullable(),
    careerPurpose: z.string().trim().max(500).default(''),
    weeklyHoursTarget: z.coerce.number().int().min(1).max(80).default(5),
    accessibility: accessibilityPrefsSchema.default({}),
    onboardingCompleted: z.boolean().default(true),
    resume: resumeDataSchema.optional(),
  })
  .refine((data) => data.standaloneMode || Boolean(data.streamId && data.streamId.length > 0), {
    message: 'Select an educational stream or enable standalone course mode',
    path: ['streamId'],
  });

export const learnerProfileSchema = z.object({
  userId: z.string(),
  locale: z.string(),
  timezone: z.string(),
  preferredLanguage: z.string(),
  educationLevel: z.enum(EDUCATION_LEVELS),
  standaloneMode: z.boolean(),
  streamId: z.string().nullable(),
  specializationId: z.string().nullable(),
  careerPathId: z.string().nullable(),
  careerPurpose: z.string(),
  weeklyHoursTarget: z.number().int(),
  accessibility: accessibilityPrefsSchema,
  onboardingCompleted: z.boolean(),
  resume: resumeDataSchema.optional(),
  updatedAt: z.string(),
});

export const streamSummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  typicalDuration: z.string(),
});

export const specializationSummarySchema = z.object({
  id: z.string(),
  streamId: z.string(),
  name: z.string(),
  description: z.string(),
});

export const careerPathSummarySchema = z.object({
  id: z.string(),
  specializationId: z.string(),
  title: z.string(),
  description: z.string(),
  region: z.string(),
});

export type AccessibilityPrefs = z.infer<typeof accessibilityPrefsSchema>;
export type ResumePersonalInfo = z.infer<typeof resumePersonalInfoSchema>;
export type ResumeEducation = z.infer<typeof resumeEducationSchema>;
export type ResumeSkills = z.infer<typeof resumeSkillsSchema>;
export type ResumeCertification = z.infer<typeof resumeCertificationSchema>;
export type ResumeProject = z.infer<typeof resumeProjectSchema>;
export type ResumeCareerPreferences = z.infer<typeof resumeCareerPreferencesSchema>;
export type ResumeData = z.infer<typeof resumeDataSchema>;
export type ResumeUpdateInput = z.infer<typeof resumeUpdateInputSchema>;
export type LearnerProfileInput = z.infer<typeof learnerProfileInputSchema>;
export type LearnerProfile = z.infer<typeof learnerProfileSchema>;
export type StreamSummary = z.infer<typeof streamSummarySchema>;
export type SpecializationSummary = z.infer<typeof specializationSummarySchema>;
export type CareerPathSummary = z.infer<typeof careerPathSummarySchema>;

export interface ResumeCourseRecord {
  id: string;
  title: string;
  status: 'completed' | 'in_progress';
  completedTopics: number;
  totalTopics: number;
  progressPercent: number;
}

export interface AutoSyncedResumeData {
  fullName: string;
  email: string;
  educationLevel: EducationLevel;
  standaloneMode: boolean;
  streamId: string | null;
  streamName: string | null;
  specializationId: string | null;
  specializationName: string | null;
  careerPathId: string | null;
  careerPathTitle: string | null;
  careerPurpose: string;
  weeklyHoursTarget: number;
  courses: ResumeCourseRecord[];
  autoSkills: string[];
  masteredConcepts: string[];
  learningProgressPercent: number;
  achievementsCount: number;
  internshipsCount: number;
}

export interface ResumeProfilePayload {
  auto: AutoSyncedResumeData;
  manual: ResumeData;
  profile: LearnerProfile | null;
}
