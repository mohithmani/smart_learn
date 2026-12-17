import { z } from 'zod';

export const OPPORTUNITY_KINDS = ['hackathon', 'internship', 'competition'] as const;
export type OpportunityKind = (typeof OPPORTUNITY_KINDS)[number];

export const createOpportunitySchema = z.object({
  title: z.string().trim().min(3).max(160),
  kind: z.enum(OPPORTUNITY_KINDS),
  provider: z.string().trim().min(2).max(120),
  officialUrl: z.string().url(),
  eligibility: z.string().trim().min(3).max(300),
  streamId: z.string().trim().nullable().default(null),
  expiresAt: z.string().min(4),
});

export const gameSessionInputSchema = z.object({
  durationSeconds: z.coerce.number().int().min(5).max(1800),
  score: z.coerce.number().min(0).max(100),
  skillFocus: z.string().trim().min(2).max(80),
});

export interface OpportunityRecord {
  id: string;
  title: string;
  kind: OpportunityKind;
  provider: string;
  officialUrl: string;
  eligibility: string;
  streamId: string | null;
  postedAt: string;
  expiresAt: string;
}

export interface CognitiveGameDefinition {
  id: string;
  title: string;
  skillFocus: string;
  estimatedMinutes: number;
  disclaimer: string;
}

export interface GameParticipationRecord {
  id: string;
  userId: string;
  gameId: string;
  durationSeconds: number;
  score: number;
  skillFocus: string;
  nonClinicalNote: string;
  completedAt: string;
}

export type CreateOpportunityInput = z.infer<typeof createOpportunitySchema>;
export type GameSessionInput = z.infer<typeof gameSessionInputSchema>;

export const saveMindTrainingProgressSchema = z.object({
  watchedCompleted: z.boolean().default(false),
  reflectionAnswers: z.record(z.string(), z.string().max(2000)).default({}),
});

export type SaveMindTrainingProgressInput = z.infer<typeof saveMindTrainingProgressSchema>;

export interface MindTrainingReflectionQuestion {
  id: string;
  prompt: string;
}

export interface MindTrainingVideoItem {
  videoId: string;
  embedUrl: string;
  watchUrl: string;
  title: string;
  channelName: string;
  reflectionQuestions: MindTrainingReflectionQuestion[];
}

export interface MindTrainingVideoProgress {
  userId: string;
  videoId: string;
  watchedCompleted: boolean;
  completedAt?: string;
  reflectionAnswers: Record<string, string>;
  updatedAt: string;
}

export const CSE_SPECIALIZATION_IDS = [
  'spec-cs-mern',
  'spec-cs-aiml',
  'spec-cs-cloud-devops',
  'spec-cs-cybersecurity',
] as const;
export type CseSpecializationId = (typeof CSE_SPECIALIZATION_IDS)[number];

export const DISCOVERY_OPPORTUNITY_CATEGORIES = [
  'hackathons',
  'workshops',
  'coding_competitions',
  'coding_platforms',
] as const;
export type DiscoveryOpportunityCategory = (typeof DISCOVERY_OPPORTUNITY_CATEGORIES)[number];

export const STUDENT_SKILL_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type StudentSkillLevel = (typeof STUDENT_SKILL_LEVELS)[number];

export const discoveredOpportunitySchema = z.object({
  id: z.string().min(1),
  eventName: z.string().min(2),
  category: z.enum(DISCOVERY_OPPORTUNITY_CATEGORIES),
  subType: z.string().min(2),
  specializationId: z.enum(CSE_SPECIALIZATION_IDS),
  organiser: z.string().min(2),
  platform: z.string().min(2),
  shortExplanation: z.string().min(5),
  skillsRequired: z.array(z.string()).default([]),
  suitableLevel: z.enum(['beginner', 'intermediate', 'advanced', 'beginner_friendly']),
  eligibility: z.string().default('Check official event page'),
  entryFee: z.string().default('Not specified'),
  cashPrize: z.string().default('Not announced'),
  registrationDeadline: z.string().min(2),
  eventDate: z.string().min(2),
  mode: z.enum(['online', 'offline', 'hybrid']),
  officialRegistrationLink: z.string().url(),
  lastCheckedAt: z.string(),
  recommendationReason: z.string().min(5),
  relevanceScore: z.number().min(0).max(100),
});

export type DiscoveredOpportunity = z.infer<typeof discoveredOpportunitySchema>;

export const discoverOpportunitiesRequestSchema = z.object({
  specializationId: z.enum(CSE_SPECIALIZATION_IDS).optional(),
  skillLevel: z.enum(STUDENT_SKILL_LEVELS).optional(),
  categories: z.array(z.enum(DISCOVERY_OPPORTUNITY_CATEGORIES)).optional(),
  allowExternalCloud: z.boolean().default(false),
});

export type DiscoverOpportunitiesRequest = z.infer<typeof discoverOpportunitiesRequestSchema>;

export const opportunityInteractionSchema = z.object({
  opportunityId: z.string().min(1),
  action: z.enum(['save', 'interested', 'registered']),
});

export type OpportunityInteractionInput = z.infer<typeof opportunityInteractionSchema>;

export interface StudentOpportunityState {
  studentId: string;
  preferredSpecialization: CseSpecializationId;
  preferredCategories: DiscoveryOpportunityCategory[];
  savedOpportunityIds: string[];
  interestedOpportunityIds: string[];
  registeredOpportunityIds: string[];
  searchHistory: Array<{
    searchedAt: string;
    specializationId: CseSpecializationId;
    skillLevel: StudentSkillLevel;
    searchRequirement: string;
  }>;
  recommendationHistory: Array<{
    recommendedAt: string;
    opportunityId: string;
    eventName: string;
    reason: string;
  }>;
  updatedAt: string;
}

export const CODING_PRACTICE_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
export type CodingPracticeDifficulty = (typeof CODING_PRACTICE_DIFFICULTIES)[number];

export const codingPlatformSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2),
  purpose: z.string().min(5),
  focusAreas: z.array(z.string()).default([]),
  suitableSkillLevel: z.enum([
    'beginner',
    'intermediate',
    'advanced',
    'beginner_to_advanced',
    'all_levels',
  ]),
  officialUrl: z.string().url(),
  isCompetitiveProgramming: z.boolean().default(true),
});

export type CodingPlatformInfo = z.infer<typeof codingPlatformSchema>;

export const codingChallengeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2),
  platform: z.string().min(2),
  programmingLanguage: z.string().min(1),
  relatedConcept: z.string().min(2),
  difficulty: z.enum(CODING_PRACTICE_DIFFICULTIES),
  specializationId: z.enum(CSE_SPECIALIZATION_IDS),
  skillsRequired: z.array(z.string()).default([]),
  shortExplanation: z.string().min(5),
  challengeUrl: z.string().url(),
  recommendationReason: z.string().min(5),
  source: z.enum(['curated', 'gemini']).default('curated'),
  relevanceScore: z.number().min(0).max(100).default(75),
});

export type CodingChallenge = z.infer<typeof codingChallengeSchema>;

export const codingPracticeRecommendRequestSchema = z.object({
  specializationId: z.enum(CSE_SPECIALIZATION_IDS).optional(),
  difficulty: z.enum(CODING_PRACTICE_DIFFICULTIES).optional(),
  platform: z.string().optional(),
  allowExternalCloud: z.boolean().default(false),
});

export type CodingPracticeRecommendRequest = z.infer<typeof codingPracticeRecommendRequestSchema>;

export const codingChallengeProgressActionSchema = z.object({
  challengeId: z.string().min(1),
  challengeTitle: z.string().min(1).optional(),
  platform: z.string().min(1).optional(),
  relatedConcept: z.string().min(1).optional(),
  difficulty: z.enum(CODING_PRACTICE_DIFFICULTIES).optional(),
  action: z.enum(['save', 'unsave', 'attempt', 'complete', 'record_performance']),
  selfScore: z.string().max(100).optional(),
  timeSpentMinutes: z.number().int().min(1).max(1440).optional(),
  notes: z.string().max(1000).optional(),
});

export type CodingChallengeProgressAction = z.infer<typeof codingChallengeProgressActionSchema>;

export const codingConceptTodoSchema = z.object({
  topicName: z.string().min(2).max(200),
  challengeTitle: z.string().max(200).optional(),
  specializationId: z.enum(CSE_SPECIALIZATION_IDS).optional(),
  reason: z.string().max(500).optional(),
});

export type CodingConceptTodoInput = z.infer<typeof codingConceptTodoSchema>;

export interface CodingPracticeAttemptRecord {
  challengeId: string;
  challengeTitle: string;
  platform: string;
  relatedConcept: string;
  difficulty: CodingPracticeDifficulty;
  status: 'attempted' | 'completed';
  selfScore?: string;
  timeSpentMinutes?: number;
  notes?: string;
  updatedAt: string;
}

export interface StudentCodingPracticeState {
  studentId: string;
  savedChallengeIds: string[];
  attemptedChallengeIds: string[];
  completedChallengeIds: string[];
  practiceHistory: CodingPracticeAttemptRecord[];
  updatedAt: string;
}
