import type {
  CodingChallengeProgressAction,
  CodingPracticeAttemptRecord,
  CognitiveGameDefinition,
  CreateOpportunityInput,
  CseSpecializationId,
  DiscoveredOpportunity,
  DiscoveryOpportunityCategory,
  GameParticipationRecord,
  GameSessionInput,
  MindTrainingVideoProgress,
  OpportunityRecord,
  SaveMindTrainingProgressInput,
  StudentCodingPracticeState,
  StudentOpportunityState,
  StudentSkillLevel,
} from '@focusly/shared';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  MindTrainingProgressModel,
  StudentCodingPracticeStateModel,
  StudentOpportunityStateModel,
} from './opportunity.model.js';

export interface OpportunityAndGamesRepository {
  listOpportunities(kind?: string, streamId?: string): Promise<OpportunityRecord[]>;
  findOpportunityById(id: string): Promise<OpportunityRecord | null>;
  createOpportunity(input: CreateOpportunityInput): Promise<OpportunityRecord>;
  saveForUser(userId: string, opportunityId: string): Promise<void>;
  listSavedIds(userId: string): Promise<string[]>;
  listGames(): Promise<CognitiveGameDefinition[]>;
  findGameById(id: string): Promise<CognitiveGameDefinition | null>;
  recordGameSession(
    userId: string,
    gameId: string,
    input: GameSessionInput,
  ): Promise<GameParticipationRecord>;
  listGameHistory(userId: string): Promise<GameParticipationRecord[]>;
  saveMindTrainingProgress(
    userId: string,
    videoId: string,
    input: SaveMindTrainingProgressInput,
  ): Promise<MindTrainingVideoProgress>;
  listMindTrainingProgress(userId: string): Promise<MindTrainingVideoProgress[]>;
  getDiscoveryState(studentId: string): Promise<StudentOpportunityState>;
  saveDiscoveryRun(params: {
    studentId: string;
    specializationId: CseSpecializationId;
    skillLevel: StudentSkillLevel;
    categories: DiscoveryOpportunityCategory[];
    searchRequirement: string;
    recommendations: DiscoveredOpportunity[];
  }): Promise<StudentOpportunityState>;
  recordDiscoveryInteraction(
    studentId: string,
    opportunityId: string,
    action: 'save' | 'interested' | 'registered',
  ): Promise<StudentOpportunityState>;
  getCodingPracticeState(studentId: string): Promise<StudentCodingPracticeState>;
  recordCodingChallengeAction(
    studentId: string,
    input: CodingChallengeProgressAction,
  ): Promise<StudentCodingPracticeState>;
}

const SEED_OPPORTUNITIES: OpportunityRecord[] = [
  {
    id: 'opp-global-ai-hack',
    title: 'Global Youth Education & AI Hackathon',
    kind: 'hackathon',
    provider: 'Open Youth Innovation',
    officialUrl: 'https://example.org/opportunities/global-ai-hackathon',
    eligibility: 'Youth & university learners worldwide (ages 16–25)',
    streamId: 'stream-computer-science',
    postedAt: '2026-12-01T00:00:00.000Z',
    expiresAt: '2027-03-01T00:00:00.000Z',
  },
  {
    id: 'opp-community-health-intern',
    title: 'Community Health & Nursing Summer Fellowship',
    kind: 'internship',
    provider: 'Global Health Corps',
    officialUrl: 'https://example.org/opportunities/community-health-fellowship',
    eligibility: 'Undergraduate Nursing & Biological Sciences learners',
    streamId: 'stream-nursing',
    postedAt: '2026-12-05T00:00:00.000Z',
    expiresAt: '2027-02-15T00:00:00.000Z',
  },
  {
    id: 'opp-fintech-case-comp',
    title: 'Sustainable Finance & Entrepreneurship Case Competition',
    kind: 'competition',
    provider: 'Youth Economic Forum',
    officialUrl: 'https://example.org/opportunities/sustainable-finance-case',
    eligibility: 'Open to Business & Finance and cross-disciplinary teams',
    streamId: 'stream-business-finance',
    postedAt: '2026-12-08T00:00:00.000Z',
    expiresAt: '2027-02-28T00:00:00.000Z',
  },
];

const SEED_GAMES: CognitiveGameDefinition[] = [
  {
    id: 'game-pattern-recall',
    title: 'Pattern Sequence Recall',
    skillFocus: 'Working Memory & Pattern Recognition',
    estimatedMinutes: 3,
    disclaimer: 'Optional learning practice activity only — not a clinical or psychometric test.',
  },
  {
    id: 'game-logic-sprint',
    title: 'Logical Deduction Sprint',
    skillFocus: 'Structured Reasoning',
    estimatedMinutes: 4,
    disclaimer: 'Optional learning practice activity only — not a clinical or psychometric test.',
  },
];

export class InMemoryOpportunityAndGamesRepository implements OpportunityAndGamesRepository {
  private readonly opportunities: OpportunityRecord[] = [...SEED_OPPORTUNITIES];
  private readonly savedByUser = new Map<string, Set<string>>();
  private readonly games: CognitiveGameDefinition[] = [...SEED_GAMES];
  private readonly gameHistory: GameParticipationRecord[] = [];
  private readonly mindTrainingProgress = new Map<string, MindTrainingVideoProgress>();
  private readonly discoveryStates = new Map<string, StudentOpportunityState>();
  private readonly codingPracticeStates = new Map<string, StudentCodingPracticeState>();

  async listOpportunities(kind?: string, streamId?: string): Promise<OpportunityRecord[]> {
    return this.opportunities.filter((opp) => {
      if (kind && opp.kind !== kind) return false;
      if (streamId && opp.streamId !== streamId) return false;
      return true;
    });
  }

  async findOpportunityById(id: string): Promise<OpportunityRecord | null> {
    return this.opportunities.find((o) => o.id === id) ?? null;
  }

  async createOpportunity(input: CreateOpportunityInput): Promise<OpportunityRecord> {
    const record: OpportunityRecord = {
      ...input,
      id: `opp-${crypto.randomUUID().slice(0, 8)}`,
      postedAt: new Date().toISOString(),
    };
    this.opportunities.unshift(record);
    return record;
  }

  async saveForUser(userId: string, opportunityId: string): Promise<void> {
    const set = this.savedByUser.get(userId) ?? new Set<string>();
    set.add(opportunityId);
    this.savedByUser.set(userId, set);
  }

  async listSavedIds(userId: string): Promise<string[]> {
    return Array.from(this.savedByUser.get(userId) ?? []);
  }

  async listGames(): Promise<CognitiveGameDefinition[]> {
    return [...this.games];
  }

  async findGameById(id: string): Promise<CognitiveGameDefinition | null> {
    return this.games.find((g) => g.id === id) ?? null;
  }

  async recordGameSession(
    userId: string,
    gameId: string,
    input: GameSessionInput,
  ): Promise<GameParticipationRecord> {
    const record: GameParticipationRecord = {
      id: `gm-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      gameId,
      durationSeconds: input.durationSeconds,
      score: input.score,
      skillFocus: input.skillFocus,
      nonClinicalNote:
        'Recorded as optional practice participation; no clinical or psychometric diagnosis.',
      completedAt: new Date().toISOString(),
    };
    this.gameHistory.unshift(record);
    return record;
  }

  async listGameHistory(userId: string): Promise<GameParticipationRecord[]> {
    return this.gameHistory.filter((g) => g.userId === userId);
  }

  async saveMindTrainingProgress(
    userId: string,
    videoId: string,
    input: SaveMindTrainingProgressInput,
  ): Promise<MindTrainingVideoProgress> {
    const key = `${userId}:${videoId}`;
    const existing = this.mindTrainingProgress.get(key);
    const now = new Date().toISOString();
    const watchedCompleted = Boolean(input.watchedCompleted || existing?.watchedCompleted);
    const completedAt = watchedCompleted ? (existing?.completedAt ?? now) : undefined;
    const mergedAnswers = {
      ...(existing?.reflectionAnswers ?? {}),
      ...input.reflectionAnswers,
    };

    if (mongoose.connection.readyState === 1) {
      const doc = await MindTrainingProgressModel.findOneAndUpdate(
        { userId, videoId },
        {
          $set: {
            watchedCompleted,
            completedAt,
            reflectionAnswers: mergedAnswers,
          },
        },
        { upsert: true, new: true },
      ).exec();
      return {
        userId: doc.userId,
        videoId: doc.videoId,
        watchedCompleted: doc.watchedCompleted,
        completedAt: doc.completedAt,
        reflectionAnswers: doc.reflectionAnswers ?? {},
        updatedAt: doc.updatedAt.toISOString(),
      };
    }

    const record: MindTrainingVideoProgress = {
      userId,
      videoId,
      watchedCompleted,
      completedAt,
      reflectionAnswers: mergedAnswers,
      updatedAt: now,
    };
    this.mindTrainingProgress.set(key, record);
    return record;
  }

  async listMindTrainingProgress(userId: string): Promise<MindTrainingVideoProgress[]> {
    if (mongoose.connection.readyState === 1) {
      const docs = await MindTrainingProgressModel.find({ userId }).exec();
      return docs.map((doc) => ({
        userId: doc.userId,
        videoId: doc.videoId,
        watchedCompleted: doc.watchedCompleted,
        completedAt: doc.completedAt,
        reflectionAnswers: doc.reflectionAnswers ?? {},
        updatedAt: doc.updatedAt.toISOString(),
      }));
    }
    return Array.from(this.mindTrainingProgress.values()).filter((p) => p.userId === userId);
  }

  async getDiscoveryState(studentId: string): Promise<StudentOpportunityState> {
    if (mongoose.connection.readyState === 1) {
      const doc = await StudentOpportunityStateModel.findOne({ studentId }).exec();
      if (doc) {
        return {
          studentId: doc.studentId,
          preferredSpecialization: doc.preferredSpecialization as CseSpecializationId,
          preferredCategories: doc.preferredCategories as DiscoveryOpportunityCategory[],
          savedOpportunityIds: doc.savedOpportunityIds,
          interestedOpportunityIds: doc.interestedOpportunityIds,
          registeredOpportunityIds: doc.registeredOpportunityIds,
          searchHistory:
            (doc.searchHistory as unknown as StudentOpportunityState['searchHistory']) ?? [],
          recommendationHistory:
            (doc.recommendationHistory as unknown as StudentOpportunityState['recommendationHistory']) ??
            [],
          updatedAt: doc.updatedAt.toISOString(),
        };
      }
    }

    const existing = this.discoveryStates.get(studentId);
    if (existing) return existing;

    const fresh: StudentOpportunityState = {
      studentId,
      preferredSpecialization: 'spec-cs-mern',
      preferredCategories: ['hackathons', 'workshops', 'coding_competitions', 'coding_platforms'],
      savedOpportunityIds: [],
      interestedOpportunityIds: [],
      registeredOpportunityIds: [],
      searchHistory: [],
      recommendationHistory: [],
      updatedAt: new Date().toISOString(),
    };
    this.discoveryStates.set(studentId, fresh);
    return fresh;
  }

  async saveDiscoveryRun(params: {
    studentId: string;
    specializationId: CseSpecializationId;
    skillLevel: StudentSkillLevel;
    categories: DiscoveryOpportunityCategory[];
    searchRequirement: string;
    recommendations: DiscoveredOpportunity[];
  }): Promise<StudentOpportunityState> {
    const prev = await this.getDiscoveryState(params.studentId);
    const now = new Date().toISOString();

    const nextSearchHistory = [
      {
        searchedAt: now,
        specializationId: params.specializationId,
        skillLevel: params.skillLevel,
        searchRequirement: params.searchRequirement,
      },
      ...prev.searchHistory,
    ].slice(0, 15);

    const nextRecommendationHistory = [
      ...params.recommendations.slice(0, 5).map((r) => ({
        recommendedAt: now,
        opportunityId: r.id,
        eventName: r.eventName,
        reason: r.recommendationReason,
      })),
      ...prev.recommendationHistory,
    ].slice(0, 30);

    const next: StudentOpportunityState = {
      ...prev,
      preferredSpecialization: params.specializationId,
      preferredCategories: params.categories,
      searchHistory: nextSearchHistory,
      recommendationHistory: nextRecommendationHistory,
      updatedAt: now,
    };

    if (mongoose.connection.readyState === 1) {
      await StudentOpportunityStateModel.findOneAndUpdate(
        { studentId: params.studentId },
        {
          $set: {
            preferredSpecialization: next.preferredSpecialization,
            preferredCategories: next.preferredCategories,
            searchHistory: next.searchHistory,
            recommendationHistory: next.recommendationHistory,
          },
        },
        { upsert: true, new: true },
      ).exec();
    }

    this.discoveryStates.set(params.studentId, next);
    return next;
  }

  async recordDiscoveryInteraction(
    studentId: string,
    opportunityId: string,
    action: 'save' | 'interested' | 'registered',
  ): Promise<StudentOpportunityState> {
    const prev = await this.getDiscoveryState(studentId);
    const addUnique = (arr: string[], id: string) => (arr.includes(id) ? arr : [id, ...arr]);

    const next: StudentOpportunityState = {
      ...prev,
      savedOpportunityIds:
        action === 'save'
          ? addUnique(prev.savedOpportunityIds, opportunityId)
          : prev.savedOpportunityIds,
      interestedOpportunityIds:
        action === 'interested'
          ? addUnique(prev.interestedOpportunityIds, opportunityId)
          : prev.interestedOpportunityIds,
      registeredOpportunityIds:
        action === 'registered'
          ? addUnique(prev.registeredOpportunityIds, opportunityId)
          : prev.registeredOpportunityIds,
      updatedAt: new Date().toISOString(),
    };

    if (mongoose.connection.readyState === 1) {
      await StudentOpportunityStateModel.findOneAndUpdate(
        { studentId },
        {
          $set: {
            savedOpportunityIds: next.savedOpportunityIds,
            interestedOpportunityIds: next.interestedOpportunityIds,
            registeredOpportunityIds: next.registeredOpportunityIds,
          },
        },
        { upsert: true, new: true },
      ).exec();
    }

    this.discoveryStates.set(studentId, next);
    return next;
  }

  async getCodingPracticeState(studentId: string): Promise<StudentCodingPracticeState> {
    if (mongoose.connection.readyState === 1) {
      const doc = await StudentCodingPracticeStateModel.findOne({ studentId }).exec();
      if (doc) {
        return {
          studentId: doc.studentId,
          savedChallengeIds: doc.savedChallengeIds,
          attemptedChallengeIds: doc.attemptedChallengeIds,
          completedChallengeIds: doc.completedChallengeIds,
          practiceHistory: (doc.practiceHistory as unknown as CodingPracticeAttemptRecord[]) ?? [],
          updatedAt: doc.updatedAt.toISOString(),
        };
      }
    }

    const existing = this.codingPracticeStates.get(studentId);
    if (existing) return existing;

    const initial: StudentCodingPracticeState = {
      studentId,
      savedChallengeIds: [],
      attemptedChallengeIds: [],
      completedChallengeIds: [],
      practiceHistory: [],
      updatedAt: new Date().toISOString(),
    };
    this.codingPracticeStates.set(studentId, initial);
    return initial;
  }

  async recordCodingChallengeAction(
    studentId: string,
    input: CodingChallengeProgressAction,
  ): Promise<StudentCodingPracticeState> {
    const prev = await this.getCodingPracticeState(studentId);
    const addUnique = (arr: string[], id: string) => (arr.includes(id) ? arr : [id, ...arr]);
    const removeId = (arr: string[], id: string) => arr.filter((item) => item !== id);

    let savedChallengeIds = prev.savedChallengeIds;
    let attemptedChallengeIds = prev.attemptedChallengeIds;
    let completedChallengeIds = prev.completedChallengeIds;

    if (input.action === 'save') {
      savedChallengeIds = addUnique(savedChallengeIds, input.challengeId);
    } else if (input.action === 'unsave') {
      savedChallengeIds = removeId(savedChallengeIds, input.challengeId);
    } else if (input.action === 'attempt') {
      attemptedChallengeIds = addUnique(attemptedChallengeIds, input.challengeId);
    } else if (input.action === 'complete') {
      attemptedChallengeIds = addUnique(attemptedChallengeIds, input.challengeId);
      completedChallengeIds = addUnique(completedChallengeIds, input.challengeId);
    }

    let practiceHistory = [...prev.practiceHistory];
    if (
      input.action === 'attempt' ||
      input.action === 'complete' ||
      input.action === 'record_performance'
    ) {
      const existingEntry = practiceHistory.find((h) => h.challengeId === input.challengeId);
      const nextStatus: 'attempted' | 'completed' =
        input.action === 'complete' || existingEntry?.status === 'completed'
          ? 'completed'
          : 'attempted';

      const record: CodingPracticeAttemptRecord = {
        challengeId: input.challengeId,
        challengeTitle: input.challengeTitle ?? existingEntry?.challengeTitle ?? input.challengeId,
        platform: input.platform ?? existingEntry?.platform ?? 'External Platform',
        relatedConcept: input.relatedConcept ?? existingEntry?.relatedConcept ?? 'Problem Solving',
        difficulty: input.difficulty ?? existingEntry?.difficulty ?? 'beginner',
        status: nextStatus,
        selfScore: input.selfScore ?? existingEntry?.selfScore,
        timeSpentMinutes: input.timeSpentMinutes ?? existingEntry?.timeSpentMinutes,
        notes: input.notes ?? existingEntry?.notes,
        updatedAt: new Date().toISOString(),
      };

      practiceHistory = [
        record,
        ...practiceHistory.filter((h) => h.challengeId !== input.challengeId),
      ].slice(0, 50);
    }

    const next: StudentCodingPracticeState = {
      studentId,
      savedChallengeIds,
      attemptedChallengeIds,
      completedChallengeIds,
      practiceHistory,
      updatedAt: new Date().toISOString(),
    };

    if (mongoose.connection.readyState === 1) {
      await StudentCodingPracticeStateModel.findOneAndUpdate(
        { studentId },
        {
          $set: {
            savedChallengeIds: next.savedChallengeIds,
            attemptedChallengeIds: next.attemptedChallengeIds,
            completedChallengeIds: next.completedChallengeIds,
            practiceHistory: next.practiceHistory,
          },
        },
        { upsert: true, new: true },
      ).exec();
    }

    this.codingPracticeStates.set(studentId, next);
    return next;
  }
}
