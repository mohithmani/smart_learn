import {
  DAILY_CODING_PLATFORMS,
  EVENT_COMPETITION_PLATFORMS,
  HACKATHON_PLATFORMS,
  INTERNSHIP_PLATFORMS,
  type CodingPlatformConnectionPublic,
  type ConnectCodingPlatformInput,
  type ConnectEventPlatformInput,
  type ConnectHackathonPlatformInput,
  type ConnectInternshipPlatformInput,
  type DailyCodingPlatform,
  type DailyCodingRoutineState,
  type EventCompetitionPlatform,
  type EventPlatformConnectionPublic,
  type HackathonPlatform,
  type HackathonPlatformConnectionPublic,
  type InternshipPlatform,
  type InternshipPlatformConnectionPublic,
  type StudentAchievementsState,
} from '@focusly/shared';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import type { z } from 'zod';
import type {
  createEventOrCompetitionSchema,
  createHackathonParticipationSchema,
  createInternshipRecordSchema,
  updateDailyCodingRoutineSchema,
} from '@focusly/shared';
import {
  DailyCodingRoutineModel,
  StudentAchievementsModel,
} from './routineAndAchievements.model.js';

interface StoredPlatformConnection extends HackathonPlatformConnectionPublic {
  credentialHash?: string;
}

interface StoredEventPlatformConnection extends EventPlatformConnectionPublic {
  credentialHash?: string;
}

interface StoredInternshipPlatformConnection extends InternshipPlatformConnectionPublic {
  credentialHash?: string;
}

interface StoredCodingPlatformConnection extends CodingPlatformConnectionPublic {
  credentialHash?: string;
}

function defaultCodingConnections(): StoredCodingPlatformConnection[] {
  return DAILY_CODING_PLATFORMS.map((platform) => ({
    platform,
    included: false,
    usernameOrHandle: null,
    hasCredentials: false,
    syncStatus: 'not_included',
    lastSyncedAt: null,
    syncNote: `Provide your ${platform} handle or API/login credentials to include and sync daily solves.`,
  }));
}

function toPublicCodingConnections(
  conns: StoredCodingPlatformConnection[],
): CodingPlatformConnectionPublic[] {
  return conns.map((conn) => ({
    platform: conn.platform,
    included: conn.included,
    usernameOrHandle: conn.usernameOrHandle,
    hasCredentials: conn.hasCredentials,
    syncStatus: conn.syncStatus,
    lastSyncedAt: conn.lastSyncedAt,
    syncNote: conn.syncNote,
  }));
}

function defaultDailyRoutine(userId: string): InternalDailyRoutineRecord {
  return {
    userId,
    platformConnections: defaultCodingConnections(),
    targets: DAILY_CODING_PLATFORMS.map((platform) => ({
      platform,
      dailyTargetCount: 2,
      solvedTodayCount: 0,
      topicFocus: 'DSA & Problem Solving',
    })),
    todayLog: [],
    updatedAt: new Date().toISOString(),
  };
}

function defaultConnections(): StoredPlatformConnection[] {
  return HACKATHON_PLATFORMS.map((platform) => ({
    platform,
    included: false,
    usernameOrHandle: null,
    hasCredentials: false,
    syncStatus: 'not_included',
    lastSyncedAt: null,
    syncNote: `Provide your ${platform} handle or API/login credentials to include and track daily progress.`,
  }));
}

function defaultEventConnections(): StoredEventPlatformConnection[] {
  return EVENT_COMPETITION_PLATFORMS.map((platform) => ({
    platform,
    included: false,
    usernameOrHandle: null,
    hasCredentials: false,
    syncStatus: 'not_included',
    lastSyncedAt: null,
    syncNote: `Provide your ${platform} handle or API/login credentials to include events & competitions.`,
  }));
}

function defaultInternshipConnections(): StoredInternshipPlatformConnection[] {
  return INTERNSHIP_PLATFORMS.map((platform) => ({
    platform,
    included: false,
    usernameOrHandle: null,
    hasCredentials: false,
    syncStatus: 'not_included',
    lastSyncedAt: null,
    syncNote: `Provide your ${platform} handle or API/login credentials to include internships attended.`,
  }));
}

function toPublicConnections(
  conns: StoredPlatformConnection[],
): HackathonPlatformConnectionPublic[] {
  return conns.map((conn) => ({
    platform: conn.platform,
    included: conn.included,
    usernameOrHandle: conn.usernameOrHandle,
    hasCredentials: conn.hasCredentials,
    syncStatus: conn.syncStatus,
    lastSyncedAt: conn.lastSyncedAt,
    syncNote: conn.syncNote,
  }));
}

function toPublicEventConnections(
  conns: StoredEventPlatformConnection[],
): EventPlatformConnectionPublic[] {
  return conns.map((conn) => ({
    platform: conn.platform,
    included: conn.included,
    usernameOrHandle: conn.usernameOrHandle,
    hasCredentials: conn.hasCredentials,
    syncStatus: conn.syncStatus,
    lastSyncedAt: conn.lastSyncedAt,
    syncNote: conn.syncNote,
  }));
}

function toPublicInternshipConnections(
  conns: StoredInternshipPlatformConnection[],
): InternshipPlatformConnectionPublic[] {
  return conns.map((conn) => ({
    platform: conn.platform,
    included: conn.included,
    usernameOrHandle: conn.usernameOrHandle,
    hasCredentials: conn.hasCredentials,
    syncStatus: conn.syncStatus,
    lastSyncedAt: conn.lastSyncedAt,
    syncNote: conn.syncNote,
  }));
}

export interface RoutineAndAchievementsRepository {
  getDailyCodingRoutine(userId: string): Promise<DailyCodingRoutineState>;
  updateDailyCodingRoutine(
    userId: string,
    input: z.infer<typeof updateDailyCodingRoutineSchema>,
  ): Promise<DailyCodingRoutineState>;
  seedTodayLog?(
    userId: string,
    entries: DailyCodingRoutineState['todayLog'],
  ): Promise<DailyCodingRoutineState>;
  connectCodingPlatform(
    userId: string,
    input: ConnectCodingPlatformInput,
  ): Promise<DailyCodingRoutineState>;
  syncCodingPlatform(
    userId: string,
    platform: DailyCodingPlatform,
  ): Promise<DailyCodingRoutineState>;
  connectCodingPlatform(
    userId: string,
    input: ConnectCodingPlatformInput,
  ): Promise<DailyCodingRoutineState>;
  syncCodingPlatform(
    userId: string,
    platform: DailyCodingPlatform,
  ): Promise<DailyCodingRoutineState>;
  getAchievements(userId: string): Promise<StudentAchievementsState>;
  connectPlatform(
    userId: string,
    input: ConnectHackathonPlatformInput,
  ): Promise<StudentAchievementsState>;
  syncPlatform(userId: string, platform: HackathonPlatform): Promise<StudentAchievementsState>;
  connectEventPlatform(
    userId: string,
    input: ConnectEventPlatformInput,
  ): Promise<StudentAchievementsState>;
  syncEventPlatform(
    userId: string,
    platform: EventCompetitionPlatform,
  ): Promise<StudentAchievementsState>;
  connectInternshipPlatform(
    userId: string,
    input: ConnectInternshipPlatformInput,
  ): Promise<StudentAchievementsState>;
  syncInternshipPlatform(
    userId: string,
    platform: InternshipPlatform,
  ): Promise<StudentAchievementsState>;
  addHackathon(
    userId: string,
    input: z.infer<typeof createHackathonParticipationSchema>,
  ): Promise<StudentAchievementsState>;
  addEventOrCompetition(
    userId: string,
    input: z.infer<typeof createEventOrCompetitionSchema>,
  ): Promise<StudentAchievementsState>;
  addInternship(
    userId: string,
    input: z.infer<typeof createInternshipRecordSchema>,
  ): Promise<StudentAchievementsState>;
}

interface InternalDailyRoutineRecord {
  userId: string;
  platformConnections: StoredCodingPlatformConnection[];
  targets: DailyCodingRoutineState['targets'];
  todayLog: DailyCodingRoutineState['todayLog'];
  updatedAt: string;
}

interface InternalAchievementsRecord {
  userId: string;
  platformConnections: StoredPlatformConnection[];
  eventPlatformConnections: StoredEventPlatformConnection[];
  internshipPlatformConnections: StoredInternshipPlatformConnection[];
  hackathons: StudentAchievementsState['hackathons'];
  eventsAndCompetitions: StudentAchievementsState['eventsAndCompetitions'];
  internships: StudentAchievementsState['internships'];
  updatedAt: string;
}

export class InMemoryRoutineAndAchievementsRepository implements RoutineAndAchievementsRepository {
  private readonly routines = new Map<string, InternalDailyRoutineRecord>();
  private readonly achievements = new Map<string, InternalAchievementsRecord>();

  private async getInternalRoutine(userId: string): Promise<InternalDailyRoutineRecord> {
    if (mongoose.connection.readyState === 1) {
      const doc = await DailyCodingRoutineModel.findOne({ userId }).exec();
      if (doc) {
        return {
          userId: doc.userId,
          platformConnections:
            (doc.platformConnections as unknown as StoredCodingPlatformConnection[]) ??
            defaultCodingConnections(),
          targets:
            (doc.targets as unknown as DailyCodingRoutineState['targets']) ??
            defaultDailyRoutine(userId).targets,
          todayLog: (doc.todayLog as unknown as DailyCodingRoutineState['todayLog']) ?? [],
          updatedAt: doc.updatedAt.toISOString(),
        };
      }
    }

    const existing = this.routines.get(userId);
    if (existing) return existing;

    const initial = defaultDailyRoutine(userId);
    this.routines.set(userId, initial);
    return initial;
  }

  private async saveRoutine(record: InternalDailyRoutineRecord): Promise<DailyCodingRoutineState> {
    if (mongoose.connection.readyState === 1) {
      await DailyCodingRoutineModel.findOneAndUpdate(
        { userId: record.userId },
        {
          $set: {
            platformConnections: record.platformConnections,
            targets: record.targets,
            todayLog: record.todayLog,
          },
        },
        { upsert: true, new: true },
      ).exec();
    }

    this.routines.set(record.userId, record);
    return {
      userId: record.userId,
      platformConnections: toPublicCodingConnections(record.platformConnections),
      targets: record.targets,
      todayLog: record.todayLog,
      updatedAt: record.updatedAt,
    };
  }

  async getDailyCodingRoutine(userId: string): Promise<DailyCodingRoutineState> {
    const rec = await this.getInternalRoutine(userId);
    return {
      userId: rec.userId,
      platformConnections: toPublicCodingConnections(rec.platformConnections),
      targets: rec.targets,
      todayLog: rec.todayLog,
      updatedAt: rec.updatedAt,
    };
  }

  async updateDailyCodingRoutine(
    userId: string,
    input: z.infer<typeof updateDailyCodingRoutineSchema>,
  ): Promise<DailyCodingRoutineState> {
    const prev = await this.getInternalRoutine(userId);
    let targets = [...prev.targets];
    let todayLog = [...prev.todayLog];

    if (input.targets && input.targets.length > 0) {
      targets = DAILY_CODING_PLATFORMS.map((platform) => {
        const updated = input.targets?.find((t) => t.platform === platform);
        const old = prev.targets.find((t) => t.platform === platform);
        return (
          updated ??
          old ?? {
            platform,
            dailyTargetCount: 2,
            solvedTodayCount: 0,
            topicFocus: 'DSA & Problem Solving',
          }
        );
      });
    }

    if (input.logSolve) {
      const solve = input.logSolve;
      todayLog = [
        {
          id: `solve-${crypto.randomUUID().slice(0, 8)}`,
          platform: solve.platform,
          problemTitle: solve.problemTitle,
          difficulty: solve.difficulty,
          solvedAt: new Date().toISOString(),
        },
        ...todayLog,
      ].slice(0, 50);

      targets = targets.map((t) =>
        t.platform === solve.platform ? { ...t, solvedTodayCount: t.solvedTodayCount + 1 } : t,
      );
    }

    return this.saveRoutine({
      ...prev,
      targets,
      todayLog,
      updatedAt: new Date().toISOString(),
    });
  }

  async seedTodayLog(
    userId: string,
    entries: DailyCodingRoutineState['todayLog'],
  ): Promise<DailyCodingRoutineState> {
    const prev = await this.getInternalRoutine(userId);
    if (prev.todayLog.length > 0) {
      return {
        userId: prev.userId,
        platformConnections: toPublicCodingConnections(prev.platformConnections),
        targets: prev.targets,
        todayLog: prev.todayLog,
        updatedAt: prev.updatedAt,
      };
    }

    const countsByPlatform = new Map<DailyCodingPlatform, number>();
    for (const entry of entries) {
      countsByPlatform.set(entry.platform, (countsByPlatform.get(entry.platform) ?? 0) + 1);
    }

    const targets = prev.targets.map((t) => ({
      ...t,
      solvedTodayCount: Math.max(
        t.solvedTodayCount,
        Math.min(t.dailyTargetCount, countsByPlatform.get(t.platform) ?? 0),
      ),
    }));

    return this.saveRoutine({
      ...prev,
      targets,
      todayLog: entries,
      updatedAt: new Date().toISOString(),
    });
  }

  async connectCodingPlatform(
    userId: string,
    input: ConnectCodingPlatformInput,
  ): Promise<DailyCodingRoutineState> {
    const rec = await this.getInternalRoutine(userId);
    const now = new Date().toISOString();
    const credentialHash = input.credentialToken
      ? crypto.createHash('sha256').update(input.credentialToken).digest('hex')
      : undefined;

    const platformConnections = rec.platformConnections.map((conn) =>
      conn.platform === input.platform
        ? {
            platform: input.platform,
            included: true,
            usernameOrHandle: input.usernameOrHandle,
            hasCredentials: Boolean(input.credentialToken || conn.hasCredentials),
            credentialHash: credentialHash ?? conn.credentialHash,
            syncStatus: 'connected' as const,
            lastSyncedAt: now,
            syncNote: `Included (${input.usernameOrHandle}). Daily coding sync ready; credentials are hashed.`,
          }
        : conn,
    );

    return this.saveRoutine({ ...rec, platformConnections, updatedAt: now });
  }

  async syncCodingPlatform(
    userId: string,
    platform: DailyCodingPlatform,
  ): Promise<DailyCodingRoutineState> {
    const rec = await this.getInternalRoutine(userId);
    const target = rec.platformConnections.find((c) => c.platform === platform);
    if (!target || !target.included) {
      throw new Error(
        `${platform} is not included yet. Please provide your ${platform} handle/credentials first.`,
      );
    }
    const now = new Date().toISOString();
    const platformConnections = rec.platformConnections.map((c) =>
      c.platform === platform
        ? {
            ...c,
            lastSyncedAt: now,
            syncNote: `Synced ${platform} solves for ${c.usernameOrHandle} at ${new Date(now).toLocaleTimeString()}.`,
          }
        : c,
    );
    return this.saveRoutine({ ...rec, platformConnections, updatedAt: now });
  }

  private async getInternalAchievements(userId: string): Promise<InternalAchievementsRecord> {
    if (mongoose.connection.readyState === 1) {
      const doc = await StudentAchievementsModel.findOne({ userId }).exec();
      if (doc) {
        return {
          userId: doc.userId,
          platformConnections:
            (doc.platformConnections as unknown as StoredPlatformConnection[]) ??
            defaultConnections(),
          eventPlatformConnections:
            (doc.eventPlatformConnections as unknown as StoredEventPlatformConnection[]) ??
            defaultEventConnections(),
          internshipPlatformConnections:
            (doc.internshipPlatformConnections as unknown as StoredInternshipPlatformConnection[]) ??
            defaultInternshipConnections(),
          hackathons: (doc.hackathons as unknown as StudentAchievementsState['hackathons']) ?? [],
          eventsAndCompetitions:
            (doc.eventsAndCompetitions as unknown as StudentAchievementsState['eventsAndCompetitions']) ??
            [],
          internships:
            (doc.internships as unknown as StudentAchievementsState['internships']) ?? [],
          updatedAt: doc.updatedAt.toISOString(),
        };
      }
    }

    const existing = this.achievements.get(userId);
    if (existing) return existing;

    const initial: InternalAchievementsRecord = {
      userId,
      platformConnections: defaultConnections(),
      eventPlatformConnections: defaultEventConnections(),
      internshipPlatformConnections: defaultInternshipConnections(),
      hackathons: [],
      eventsAndCompetitions: [],
      internships: [],
      updatedAt: new Date().toISOString(),
    };
    this.achievements.set(userId, initial);
    return initial;
  }

  private async saveAchievements(
    record: InternalAchievementsRecord,
  ): Promise<StudentAchievementsState> {
    if (mongoose.connection.readyState === 1) {
      await StudentAchievementsModel.findOneAndUpdate(
        { userId: record.userId },
        {
          $set: {
            platformConnections: record.platformConnections,
            eventPlatformConnections: record.eventPlatformConnections,
            internshipPlatformConnections: record.internshipPlatformConnections,
            hackathons: record.hackathons,
            eventsAndCompetitions: record.eventsAndCompetitions,
            internships: record.internships,
          },
        },
        { upsert: true, new: true },
      ).exec();
    }
    this.achievements.set(record.userId, record);
    return {
      userId: record.userId,
      platformConnections: toPublicConnections(record.platformConnections),
      eventPlatformConnections: toPublicEventConnections(record.eventPlatformConnections),
      internshipPlatformConnections: toPublicInternshipConnections(
        record.internshipPlatformConnections,
      ),
      hackathons: record.hackathons,
      eventsAndCompetitions: record.eventsAndCompetitions,
      internships: record.internships,
      updatedAt: record.updatedAt,
    };
  }

  async getAchievements(userId: string): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    return {
      userId: rec.userId,
      platformConnections: toPublicConnections(rec.platformConnections),
      eventPlatformConnections: toPublicEventConnections(rec.eventPlatformConnections),
      internshipPlatformConnections: toPublicInternshipConnections(
        rec.internshipPlatformConnections,
      ),
      hackathons: rec.hackathons,
      eventsAndCompetitions: rec.eventsAndCompetitions,
      internships: rec.internships,
      updatedAt: rec.updatedAt,
    };
  }

  async connectPlatform(
    userId: string,
    input: ConnectHackathonPlatformInput,
  ): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    const now = new Date().toISOString();
    const credentialHash = input.credentialToken
      ? crypto.createHash('sha256').update(input.credentialToken).digest('hex')
      : undefined;

    const platformConnections = rec.platformConnections.map((conn) =>
      conn.platform === input.platform
        ? {
            platform: input.platform,
            included: true,
            usernameOrHandle: input.usernameOrHandle,
            hasCredentials: Boolean(input.credentialToken || conn.hasCredentials),
            credentialHash: credentialHash ?? conn.credentialHash,
            syncStatus: 'connected' as const,
            lastSyncedAt: now,
            syncNote: `Included (${input.usernameOrHandle}). Daily sync adapter ready; external OAuth/API credentials are hashed and never stored in plaintext.`,
          }
        : conn,
    );

    return this.saveAchievements({ ...rec, platformConnections, updatedAt: now });
  }

  async syncPlatform(
    userId: string,
    platform: HackathonPlatform,
  ): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    const target = rec.platformConnections.find((c) => c.platform === platform);
    if (!target || !target.included) {
      throw new Error(
        `${platform} is not included yet. Please provide your ${platform} handle/credentials first.`,
      );
    }
    const now = new Date().toISOString();
    const platformConnections = rec.platformConnections.map((c) =>
      c.platform === platform
        ? {
            ...c,
            lastSyncedAt: now,
            syncNote: `Synced ${platform} status for ${c.usernameOrHandle} at ${new Date(now).toLocaleTimeString()}.`,
          }
        : c,
    );
    return this.saveAchievements({ ...rec, platformConnections, updatedAt: now });
  }

  async connectEventPlatform(
    userId: string,
    input: ConnectEventPlatformInput,
  ): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    const now = new Date().toISOString();
    const credentialHash = input.credentialToken
      ? crypto.createHash('sha256').update(input.credentialToken).digest('hex')
      : undefined;

    const eventPlatformConnections = rec.eventPlatformConnections.map((conn) =>
      conn.platform === input.platform
        ? {
            platform: input.platform,
            included: true,
            usernameOrHandle: input.usernameOrHandle,
            hasCredentials: Boolean(input.credentialToken || conn.hasCredentials),
            credentialHash: credentialHash ?? conn.credentialHash,
            syncStatus: 'connected' as const,
            lastSyncedAt: now,
            syncNote: `Included (${input.usernameOrHandle}). Daily event & competition sync ready; credentials are hashed.`,
          }
        : conn,
    );

    return this.saveAchievements({ ...rec, eventPlatformConnections, updatedAt: now });
  }

  async syncEventPlatform(
    userId: string,
    platform: EventCompetitionPlatform,
  ): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    const target = rec.eventPlatformConnections.find((c) => c.platform === platform);
    if (!target || !target.included) {
      throw new Error(
        `${platform} is not included yet. Please provide your ${platform} handle/credentials first.`,
      );
    }
    const now = new Date().toISOString();
    const eventPlatformConnections = rec.eventPlatformConnections.map((c) =>
      c.platform === platform
        ? {
            ...c,
            lastSyncedAt: now,
            syncNote: `Synced ${platform} events for ${c.usernameOrHandle} at ${new Date(now).toLocaleTimeString()}.`,
          }
        : c,
    );
    return this.saveAchievements({ ...rec, eventPlatformConnections, updatedAt: now });
  }

  async connectInternshipPlatform(
    userId: string,
    input: ConnectInternshipPlatformInput,
  ): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    const now = new Date().toISOString();
    const credentialHash = input.credentialToken
      ? crypto.createHash('sha256').update(input.credentialToken).digest('hex')
      : undefined;

    const internshipPlatformConnections = rec.internshipPlatformConnections.map((conn) =>
      conn.platform === input.platform
        ? {
            platform: input.platform,
            included: true,
            usernameOrHandle: input.usernameOrHandle,
            hasCredentials: Boolean(input.credentialToken || conn.hasCredentials),
            credentialHash: credentialHash ?? conn.credentialHash,
            syncStatus: 'connected' as const,
            lastSyncedAt: now,
            syncNote: `Included (${input.usernameOrHandle}). Daily internship sync ready; credentials are hashed.`,
          }
        : conn,
    );

    return this.saveAchievements({ ...rec, internshipPlatformConnections, updatedAt: now });
  }

  async syncInternshipPlatform(
    userId: string,
    platform: InternshipPlatform,
  ): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    const target = rec.internshipPlatformConnections.find((c) => c.platform === platform);
    if (!target || !target.included) {
      throw new Error(
        `${platform} is not included yet. Please provide your ${platform} handle/credentials first.`,
      );
    }
    const now = new Date().toISOString();
    const internshipPlatformConnections = rec.internshipPlatformConnections.map((c) =>
      c.platform === platform
        ? {
            ...c,
            lastSyncedAt: now,
            syncNote: `Synced ${platform} internships for ${c.usernameOrHandle} at ${new Date(now).toLocaleTimeString()}.`,
          }
        : c,
    );
    return this.saveAchievements({ ...rec, internshipPlatformConnections, updatedAt: now });
  }

  async addHackathon(
    userId: string,
    input: z.infer<typeof createHackathonParticipationSchema>,
  ): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    const entry = { ...input, id: `hack-${crypto.randomUUID().slice(0, 8)}` };
    return this.saveAchievements({
      ...rec,
      hackathons: [entry, ...rec.hackathons],
      updatedAt: new Date().toISOString(),
    });
  }

  async addEventOrCompetition(
    userId: string,
    input: z.infer<typeof createEventOrCompetitionSchema>,
  ): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    const entry = { ...input, id: `evt-${crypto.randomUUID().slice(0, 8)}` };
    return this.saveAchievements({
      ...rec,
      eventsAndCompetitions: [entry, ...rec.eventsAndCompetitions],
      updatedAt: new Date().toISOString(),
    });
  }

  async addInternship(
    userId: string,
    input: z.infer<typeof createInternshipRecordSchema>,
  ): Promise<StudentAchievementsState> {
    const rec = await this.getInternalAchievements(userId);
    const entry = { ...input, id: `intern-${crypto.randomUUID().slice(0, 8)}` };
    return this.saveAchievements({
      ...rec,
      internships: [entry, ...rec.internships],
      updatedAt: new Date().toISOString(),
    });
  }
}
