import type { LessonSession } from '@focusly/shared';
import crypto from 'node:crypto';

export interface LessonSessionRepository {
  findByUserAndLesson(userId: string, lessonId: string): Promise<LessonSession | null>;
  findById(sessionId: string): Promise<LessonSession | null>;
  create(session: Omit<LessonSession, 'id'>): Promise<LessonSession>;
  update(session: LessonSession): Promise<LessonSession>;
}

export class InMemoryLessonSessionRepository implements LessonSessionRepository {
  private readonly sessions = new Map<string, LessonSession>();

  async findByUserAndLesson(userId: string, lessonId: string): Promise<LessonSession | null> {
    for (const session of this.sessions.values()) {
      if (session.userId === userId && session.lessonId === lessonId) {
        return session;
      }
    }
    return null;
  }

  async findById(sessionId: string): Promise<LessonSession | null> {
    return this.sessions.get(sessionId) ?? null;
  }

  async create(session: Omit<LessonSession, 'id'>): Promise<LessonSession> {
    const record: LessonSession = {
      ...session,
      id: `ls-${crypto.randomUUID().slice(0, 8)}`,
    };
    this.sessions.set(record.id, record);
    return record;
  }

  async update(session: LessonSession): Promise<LessonSession> {
    this.sessions.set(session.id, session);
    return session;
  }
}
