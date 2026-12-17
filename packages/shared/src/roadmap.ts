import { z } from 'zod';

export const ROADMAP_ITEM_STATUSES = ['pending', 'in_progress', 'completed'] as const;
export type RoadmapItemStatus = (typeof ROADMAP_ITEM_STATUSES)[number];

export const ROADMAP_ITEM_KINDS = ['concept', 'practice', 'project', 'milestone'] as const;
export type RoadmapItemKind = (typeof ROADMAP_ITEM_KINDS)[number];

export const generateRoadmapSchema = z
  .object({
    courseId: z.string().min(1).optional(),
    courseIds: z.array(z.string().min(1)).optional(),
    goal: z.string().trim().min(3).max(300).optional(),
    dailyHours: z.coerce.number().min(0.5).max(24).optional(),
    weeklyHours: z.coerce.number().int().min(1).max(80).optional(),
  })
  .refine((data) => Boolean(data.courseId || (data.courseIds && data.courseIds.length > 0)), {
    message: 'Select at least one enrolled course.',
  });

export const updateRoadmapItemSchema = z.object({
  status: z.enum(ROADMAP_ITEM_STATUSES).optional(),
  goal: z.string().trim().min(3).max(300).optional(),
  dailyHours: z.coerce.number().min(0.5).max(24).optional(),
  weeklyHours: z.coerce.number().int().min(1).max(80).optional(),
});

export interface RoadmapItem {
  id: string;
  title: string;
  kind: RoadmapItemKind;
  conceptId?: string;
  prerequisiteIds: string[];
  estimatedHours: number;
  dueDate: string;
  status: RoadmapItemStatus;
  completedAt?: string;
  rationale: string;
}

export interface RoadmapRecord {
  id: string;
  userId: string;
  courseId: string;
  courseIds?: string[];
  goal: string;
  dailyHours?: number;
  weeklyHours: number;
  version: number;
  items: RoadmapItem[];
  createdAt: string;
  updatedAt: string;
}

export type GenerateRoadmapInput = z.infer<typeof generateRoadmapSchema>;
export type UpdateRoadmapItemInput = z.infer<typeof updateRoadmapItemSchema>;

export const DAILY_CODING_PLATFORMS = ['CodeChef', 'LeetCode', 'HackerRank'] as const;
export type DailyCodingPlatform = (typeof DAILY_CODING_PLATFORMS)[number];

export const dailyProblemTargetSchema = z.object({
  platform: z.enum(DAILY_CODING_PLATFORMS),
  dailyTargetCount: z.coerce.number().int().min(1).max(20).default(2),
  solvedTodayCount: z.coerce.number().int().min(0).max(50).default(0),
  topicFocus: z.string().max(120).optional(),
});

export const updateDailyCodingRoutineSchema = z.object({
  targets: z.array(dailyProblemTargetSchema).min(1).optional(),
  logSolve: z
    .object({
      platform: z.enum(DAILY_CODING_PLATFORMS),
      problemTitle: z.string().trim().min(2).max(160),
      difficulty: z.enum(['easy', 'medium', 'hard']).default('easy'),
    })
    .optional(),
});

export const connectCodingPlatformSchema = z.object({
  platform: z.enum(DAILY_CODING_PLATFORMS),
  usernameOrHandle: z.string().trim().min(2).max(120),
  credentialToken: z.string().trim().min(2).max(300).optional(),
});

export type ConnectCodingPlatformInput = z.infer<typeof connectCodingPlatformSchema>;

export interface CodingPlatformConnectionPublic {
  platform: DailyCodingPlatform;
  included: boolean;
  usernameOrHandle: string | null;
  hasCredentials: boolean;
  syncStatus: 'connected' | 'not_included';
  lastSyncedAt: string | null;
  syncNote: string;
}

export interface DailyCodingRoutineState {
  userId: string;
  platformConnections: CodingPlatformConnectionPublic[];
  targets: Array<z.infer<typeof dailyProblemTargetSchema>>;
  todayLog: Array<{
    id: string;
    platform: DailyCodingPlatform;
    problemTitle: string;
    difficulty: 'easy' | 'medium' | 'hard';
    solvedAt: string;
  }>;
  updatedAt: string;
}

export const HACKATHON_PLATFORMS = ['Unstop', 'Devpost', 'DoraHacks'] as const;
export type HackathonPlatform = (typeof HACKATHON_PLATFORMS)[number];

export const EVENT_COMPETITION_PLATFORMS = ['Unstop', 'Internshala'] as const;
export type EventCompetitionPlatform = (typeof EVENT_COMPETITION_PLATFORMS)[number];

export const INTERNSHIP_PLATFORMS = ['Unstop', 'Internshala'] as const;
export type InternshipPlatform = (typeof INTERNSHIP_PLATFORMS)[number];

export const connectHackathonPlatformSchema = z.object({
  platform: z.enum(HACKATHON_PLATFORMS),
  usernameOrHandle: z.string().trim().min(2).max(120),
  credentialToken: z.string().trim().min(2).max(300).optional(),
});

export type ConnectHackathonPlatformInput = z.infer<typeof connectHackathonPlatformSchema>;

export const connectEventPlatformSchema = z.object({
  platform: z.enum(EVENT_COMPETITION_PLATFORMS),
  usernameOrHandle: z.string().trim().min(2).max(120),
  credentialToken: z.string().trim().min(2).max(300).optional(),
});

export type ConnectEventPlatformInput = z.infer<typeof connectEventPlatformSchema>;

export const connectInternshipPlatformSchema = z.object({
  platform: z.enum(INTERNSHIP_PLATFORMS),
  usernameOrHandle: z.string().trim().min(2).max(120),
  credentialToken: z.string().trim().min(2).max(300).optional(),
});

export type ConnectInternshipPlatformInput = z.infer<typeof connectInternshipPlatformSchema>;

export const createHackathonParticipationSchema = z.object({
  title: z.string().trim().min(2).max(160),
  platform: z.enum(['Unstop', 'Devpost', 'DoraHacks', 'Other']),
  date: z.string().trim().min(2).max(60),
  status: z.enum(['participated', 'finalist', 'winner']).default('participated'),
  projectTitle: z.string().trim().max(160).optional(),
  link: z.string().url().optional(),
});

export const createEventOrCompetitionSchema = z.object({
  title: z.string().trim().min(2).max(160),
  category: z.enum(['event', 'coding_competition']),
  organizer: z.string().trim().min(2).max(120),
  date: z.string().trim().min(2).max(60),
  outcome: z.string().trim().max(120).optional(),
  link: z.string().url().optional(),
});

export const createInternshipRecordSchema = z.object({
  company: z.string().trim().min(2).max(140),
  role: z.string().trim().min(2).max(140),
  domain: z.string().trim().min(2).max(120),
  duration: z.string().trim().min(2).max(80),
  startDate: z.string().trim().min(2).max(60),
  endDate: z.string().trim().max(60).optional(),
  status: z.enum(['completed', 'ongoing']).default('completed'),
  certificateUrl: z.string().url().optional(),
});

export interface HackathonPlatformConnectionPublic {
  platform: HackathonPlatform;
  included: boolean;
  usernameOrHandle: string | null;
  hasCredentials: boolean;
  syncStatus: 'connected' | 'not_included';
  lastSyncedAt: string | null;
  syncNote: string;
}

export interface EventPlatformConnectionPublic {
  platform: EventCompetitionPlatform;
  included: boolean;
  usernameOrHandle: string | null;
  hasCredentials: boolean;
  syncStatus: 'connected' | 'not_included';
  lastSyncedAt: string | null;
  syncNote: string;
}

export interface InternshipPlatformConnectionPublic {
  platform: InternshipPlatform;
  included: boolean;
  usernameOrHandle: string | null;
  hasCredentials: boolean;
  syncStatus: 'connected' | 'not_included';
  lastSyncedAt: string | null;
  syncNote: string;
}

export interface StudentAchievementsState {
  userId: string;
  platformConnections: HackathonPlatformConnectionPublic[];
  eventPlatformConnections: EventPlatformConnectionPublic[];
  internshipPlatformConnections: InternshipPlatformConnectionPublic[];
  hackathons: Array<z.infer<typeof createHackathonParticipationSchema> & { id: string }>;
  eventsAndCompetitions: Array<z.infer<typeof createEventOrCompetitionSchema> & { id: string }>;
  internships: Array<z.infer<typeof createInternshipRecordSchema> & { id: string }>;
  updatedAt: string;
}
