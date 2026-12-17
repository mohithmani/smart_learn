import type { PostLessonAssessmentRecord } from '@focusly/shared';
import crypto from 'node:crypto';
import {
  PostLessonAssessmentModel,
  type PostLessonAssessmentDocument,
} from './postLessonAssessment.model.js';

export interface PostLessonAssessmentRepository {
  create(
    record: Omit<PostLessonAssessmentRecord, 'id' | 'createdAt'>,
  ): Promise<PostLessonAssessmentRecord>;
  findById(assessmentId: string): Promise<PostLessonAssessmentRecord | null>;
  findBySessionId(studentId: string, sessionId: string): Promise<PostLessonAssessmentRecord | null>;
  listByStudent(studentId: string): Promise<PostLessonAssessmentRecord[]>;
  update(record: PostLessonAssessmentRecord): Promise<PostLessonAssessmentRecord>;
}

function toRecord(doc: PostLessonAssessmentDocument): PostLessonAssessmentRecord {
  return {
    id: doc.assessmentId,
    studentId: doc.studentId,
    sessionId: doc.sessionId,
    lessonId: doc.lessonId,
    lessonTitle: doc.lessonTitle,
    conceptsCovered: doc.conceptsCovered,
    questions: doc.questions,
    status: doc.status,
    answers: doc.answers,
    totalTimeSeconds: doc.totalTimeSeconds,
    scores: doc.scores,
    evaluations: doc.evaluations,
    conceptPerformance: doc.conceptPerformance,
    strengths: doc.strengths,
    weakAreas: doc.weakAreas,
    timeAnalysis: doc.timeAnalysis,
    assessedAt: doc.assessedAt,
    createdAt: doc.createdAt.toISOString(),
  };
}

export class MongoosePostLessonAssessmentRepository implements PostLessonAssessmentRepository {
  async create(
    record: Omit<PostLessonAssessmentRecord, 'id' | 'createdAt'>,
  ): Promise<PostLessonAssessmentRecord> {
    const doc = await PostLessonAssessmentModel.create({
      ...record,
      assessmentId: `pla-${crypto.randomUUID().slice(0, 10)}`,
    });
    return toRecord(doc);
  }

  async findById(assessmentId: string): Promise<PostLessonAssessmentRecord | null> {
    const doc = await PostLessonAssessmentModel.findOne({ assessmentId }).exec();
    return doc ? toRecord(doc) : null;
  }

  async findBySessionId(
    studentId: string,
    sessionId: string,
  ): Promise<PostLessonAssessmentRecord | null> {
    const doc = await PostLessonAssessmentModel.findOne({ studentId, sessionId })
      .sort({ createdAt: -1 })
      .exec();
    return doc ? toRecord(doc) : null;
  }

  async listByStudent(studentId: string): Promise<PostLessonAssessmentRecord[]> {
    const docs = await PostLessonAssessmentModel.find({ studentId }).sort({ createdAt: -1 }).exec();
    return docs.map(toRecord);
  }

  async update(record: PostLessonAssessmentRecord): Promise<PostLessonAssessmentRecord> {
    const doc = await PostLessonAssessmentModel.findOneAndUpdate(
      { assessmentId: record.id },
      {
        $set: {
          status: record.status,
          answers: record.answers,
          totalTimeSeconds: record.totalTimeSeconds,
          scores: record.scores,
          evaluations: record.evaluations,
          conceptPerformance: record.conceptPerformance,
          strengths: record.strengths,
          weakAreas: record.weakAreas,
          timeAnalysis: record.timeAnalysis,
          assessedAt: record.assessedAt,
        },
      },
      { new: true },
    ).exec();
    return doc ? toRecord(doc) : record;
  }
}

export class InMemoryPostLessonAssessmentRepository implements PostLessonAssessmentRepository {
  private readonly records = new Map<string, PostLessonAssessmentRecord>();

  async create(
    record: Omit<PostLessonAssessmentRecord, 'id' | 'createdAt'>,
  ): Promise<PostLessonAssessmentRecord> {
    const saved: PostLessonAssessmentRecord = {
      ...record,
      id: `pla-${crypto.randomUUID().slice(0, 10)}`,
      createdAt: new Date().toISOString(),
    };
    this.records.set(saved.id, saved);
    return saved;
  }

  async findById(assessmentId: string): Promise<PostLessonAssessmentRecord | null> {
    return this.records.get(assessmentId) ?? null;
  }

  async findBySessionId(
    studentId: string,
    sessionId: string,
  ): Promise<PostLessonAssessmentRecord | null> {
    const matches = Array.from(this.records.values())
      .filter((r) => r.studentId === studentId && r.sessionId === sessionId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return matches[0] ?? null;
  }

  async listByStudent(studentId: string): Promise<PostLessonAssessmentRecord[]> {
    return Array.from(this.records.values())
      .filter((r) => r.studentId === studentId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async update(record: PostLessonAssessmentRecord): Promise<PostLessonAssessmentRecord> {
    this.records.set(record.id, record);
    return record;
  }
}
