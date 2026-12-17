import type { ThreeLevelAssessmentSession } from '@focusly/shared';
import crypto from 'node:crypto';
import {
  ThreeLevelAssessmentModel,
  type ThreeLevelAssessmentDocument,
} from './threeLevelAssessment.model.js';

export interface ThreeLevelAssessmentRepository {
  create(
    session: Omit<ThreeLevelAssessmentSession, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<ThreeLevelAssessmentSession>;
  findById(sessionId: string): Promise<ThreeLevelAssessmentSession | null>;
  findLatestByUserAndSpecialization(
    userId: string,
    specializationId: string,
  ): Promise<ThreeLevelAssessmentSession | null>;
  findLatestCompletedByUser(userId: string): Promise<ThreeLevelAssessmentSession | null>;
  update(session: ThreeLevelAssessmentSession): Promise<ThreeLevelAssessmentSession>;
}

function toSession(doc: ThreeLevelAssessmentDocument): ThreeLevelAssessmentSession {
  return {
    id: doc.sessionId,
    userId: doc.userId,
    domainId: doc.domainId,
    specializationId: doc.specializationId,
    specializationName: doc.specializationName,
    selectedConceptIds: doc.selectedConceptIds,
    additionalKnowledge: doc.additionalKnowledge,
    weeklyHours: doc.weeklyHours,
    status: doc.status,
    currentLevel: doc.currentLevel,
    currentQuestionIndex: doc.currentQuestionIndex,
    levels: doc.levels,
    finalReport: doc.finalReport,
    generatedRoadmapId: doc.generatedRoadmapId,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export class MongooseThreeLevelAssessmentRepository implements ThreeLevelAssessmentRepository {
  async create(
    session: Omit<ThreeLevelAssessmentSession, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<ThreeLevelAssessmentSession> {
    const doc = await ThreeLevelAssessmentModel.create({
      ...session,
      sessionId: `tla-${crypto.randomUUID().slice(0, 10)}`,
    });
    return toSession(doc);
  }

  async findById(sessionId: string): Promise<ThreeLevelAssessmentSession | null> {
    const doc = await ThreeLevelAssessmentModel.findOne({ sessionId }).exec();
    return doc ? toSession(doc) : null;
  }

  async findLatestByUserAndSpecialization(
    userId: string,
    specializationId: string,
  ): Promise<ThreeLevelAssessmentSession | null> {
    const doc = await ThreeLevelAssessmentModel.findOne({ userId, specializationId })
      .sort({ updatedAt: -1 })
      .exec();
    return doc ? toSession(doc) : null;
  }

  async findLatestCompletedByUser(userId: string): Promise<ThreeLevelAssessmentSession | null> {
    const doc = await ThreeLevelAssessmentModel.findOne({ userId, status: 'completed' })
      .sort({ updatedAt: -1 })
      .exec();
    return doc ? toSession(doc) : null;
  }

  async update(session: ThreeLevelAssessmentSession): Promise<ThreeLevelAssessmentSession> {
    const doc = await ThreeLevelAssessmentModel.findOneAndUpdate(
      { sessionId: session.id },
      {
        $set: {
          status: session.status,
          currentLevel: session.currentLevel,
          currentQuestionIndex: session.currentQuestionIndex,
          levels: session.levels,
          finalReport: session.finalReport,
          generatedRoadmapId: session.generatedRoadmapId,
        },
      },
      { new: true },
    ).exec();
    return doc ? toSession(doc) : session;
  }
}

export class InMemoryThreeLevelAssessmentRepository implements ThreeLevelAssessmentRepository {
  private readonly sessions = new Map<string, ThreeLevelAssessmentSession>();

  async create(
    session: Omit<ThreeLevelAssessmentSession, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<ThreeLevelAssessmentSession> {
    const now = new Date().toISOString();
    const saved: ThreeLevelAssessmentSession = {
      ...session,
      id: `tla-${crypto.randomUUID().slice(0, 10)}`,
      createdAt: now,
      updatedAt: now,
    };
    this.sessions.set(saved.id, saved);
    return saved;
  }

  async findById(sessionId: string): Promise<ThreeLevelAssessmentSession | null> {
    return this.sessions.get(sessionId) ?? null;
  }

  async findLatestByUserAndSpecialization(
    userId: string,
    specializationId: string,
  ): Promise<ThreeLevelAssessmentSession | null> {
    const matches = Array.from(this.sessions.values())
      .filter((s) => s.userId === userId && s.specializationId === specializationId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return matches[0] ?? null;
  }

  async findLatestCompletedByUser(userId: string): Promise<ThreeLevelAssessmentSession | null> {
    const matches = Array.from(this.sessions.values())
      .filter((s) => s.userId === userId && s.status === 'completed')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return matches[0] ?? null;
  }

  async update(session: ThreeLevelAssessmentSession): Promise<ThreeLevelAssessmentSession> {
    const updated: ThreeLevelAssessmentSession = {
      ...session,
      updatedAt: new Date().toISOString(),
    };
    this.sessions.set(updated.id, updated);
    return updated;
  }
}
