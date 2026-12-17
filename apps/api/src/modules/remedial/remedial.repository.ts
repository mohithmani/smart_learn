import type { LearningTodoTask, RemedialQuestion, StudentAdaptiveProfile } from '@focusly/shared';
import crypto from 'node:crypto';
import {
  LearningTodoModel,
  StudentAdaptiveProfileModel,
  type LearningTodoDocument,
  type StudentAdaptiveProfileDocument,
} from './remedial.model.js';

export interface RemedialRepository {
  listTodosByStudent(studentId: string): Promise<LearningTodoTask[]>;
  findTodoById(taskId: string): Promise<LearningTodoTask | null>;
  findTodoByStudentAndTopic(studentId: string, topicName: string): Promise<LearningTodoTask | null>;
  upsertTodoByTopic(
    task: Omit<LearningTodoTask, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<LearningTodoTask>;
  updateTodo(task: LearningTodoTask): Promise<LearningTodoTask>;
  getProfile(studentId: string): Promise<StudentAdaptiveProfile | null>;
  upsertProfile(profile: StudentAdaptiveProfile): Promise<StudentAdaptiveProfile>;
  savePendingReassessment(taskId: string, questions: RemedialQuestion[]): Promise<void>;
  getPendingReassessment(taskId: string): Promise<RemedialQuestion[] | null>;
}

function toTodo(doc: LearningTodoDocument): LearningTodoTask {
  return {
    id: doc.taskId,
    studentId: doc.studentId,
    sourceAssessmentId: doc.sourceAssessmentId,
    lessonTitle: doc.lessonTitle,
    topicName: doc.topicName,
    title: doc.title,
    reason: doc.reason,
    currentUnderstandingLevel: doc.currentUnderstandingLevel,
    priority: doc.priority,
    recommendedTeachingApproach: doc.recommendedTeachingApproach,
    status: doc.status,
    previousExplanationsUsed: doc.previousExplanationsUsed,
    attempts: doc.attempts,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toProfile(doc: StudentAdaptiveProfileDocument): StudentAdaptiveProfile {
  return {
    studentId: doc.studentId,
    conceptsMastered: doc.conceptsMastered,
    conceptsRequiringRevision: doc.conceptsRequiringRevision,
    previousScores: doc.previousScores,
    currentScorePercentage: doc.currentScorePercentage,
    performanceImprovementDelta: doc.performanceImprovementDelta,
    repeatedMistakes: doc.repeatedMistakes ?? [],
    attemptsByConcept: doc.attemptsByConcept ?? {},
    timeByConceptSeconds: doc.timeByConceptSeconds ?? {},
    workingLearningPreference: doc.workingLearningPreference,
    preferenceNote: doc.preferenceNote,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export class MongooseRemedialRepository implements RemedialRepository {
  private readonly pendingReassessments = new Map<string, RemedialQuestion[]>();

  async listTodosByStudent(studentId: string): Promise<LearningTodoTask[]> {
    const docs = await LearningTodoModel.find({ studentId }).sort({ updatedAt: -1 }).exec();
    return docs.map(toTodo);
  }

  async findTodoById(taskId: string): Promise<LearningTodoTask | null> {
    const doc = await LearningTodoModel.findOne({ taskId }).exec();
    return doc ? toTodo(doc) : null;
  }

  async findTodoByStudentAndTopic(
    studentId: string,
    topicName: string,
  ): Promise<LearningTodoTask | null> {
    const doc = await LearningTodoModel.findOne({ studentId, topicName }).exec();
    return doc ? toTodo(doc) : null;
  }

  async upsertTodoByTopic(
    task: Omit<LearningTodoTask, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<LearningTodoTask> {
    const existing = await this.findTodoByStudentAndTopic(task.studentId, task.topicName);
    const doc = await LearningTodoModel.findOneAndUpdate(
      { studentId: task.studentId, topicName: task.topicName },
      {
        $set: {
          sourceAssessmentId: task.sourceAssessmentId,
          lessonTitle: task.lessonTitle,
          title: task.title,
          reason: task.reason,
          currentUnderstandingLevel: task.currentUnderstandingLevel,
          priority: task.priority,
          recommendedTeachingApproach: task.recommendedTeachingApproach,
          status: task.status,
          attempts: task.attempts,
        },
        $setOnInsert: {
          taskId: existing?.id ?? `todo-${crypto.randomUUID().slice(0, 8)}`,
          previousExplanationsUsed: task.previousExplanationsUsed,
        },
      },
      { upsert: true, new: true },
    ).exec();
    return toTodo(doc);
  }

  async updateTodo(task: LearningTodoTask): Promise<LearningTodoTask> {
    const doc = await LearningTodoModel.findOneAndUpdate(
      { taskId: task.id },
      {
        $set: {
          currentUnderstandingLevel: task.currentUnderstandingLevel,
          priority: task.priority,
          recommendedTeachingApproach: task.recommendedTeachingApproach,
          status: task.status,
          previousExplanationsUsed: task.previousExplanationsUsed,
          attempts: task.attempts,
        },
      },
      { new: true },
    ).exec();
    return doc ? toTodo(doc) : task;
  }

  async getProfile(studentId: string): Promise<StudentAdaptiveProfile | null> {
    const doc = await StudentAdaptiveProfileModel.findOne({ studentId }).exec();
    return doc ? toProfile(doc) : null;
  }

  async upsertProfile(profile: StudentAdaptiveProfile): Promise<StudentAdaptiveProfile> {
    const doc = await StudentAdaptiveProfileModel.findOneAndUpdate(
      { studentId: profile.studentId },
      { $set: profile },
      { upsert: true, new: true },
    ).exec();
    return toProfile(doc);
  }

  async savePendingReassessment(taskId: string, questions: RemedialQuestion[]): Promise<void> {
    this.pendingReassessments.set(taskId, questions);
  }

  async getPendingReassessment(taskId: string): Promise<RemedialQuestion[] | null> {
    return this.pendingReassessments.get(taskId) ?? null;
  }
}

export class InMemoryRemedialRepository implements RemedialRepository {
  private readonly todos = new Map<string, LearningTodoTask>();
  private readonly profiles = new Map<string, StudentAdaptiveProfile>();
  private readonly pendingReassessments = new Map<string, RemedialQuestion[]>();

  async listTodosByStudent(studentId: string): Promise<LearningTodoTask[]> {
    return Array.from(this.todos.values())
      .filter((t) => t.studentId === studentId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async findTodoById(taskId: string): Promise<LearningTodoTask | null> {
    return this.todos.get(taskId) ?? null;
  }

  async findTodoByStudentAndTopic(
    studentId: string,
    topicName: string,
  ): Promise<LearningTodoTask | null> {
    return (
      Array.from(this.todos.values()).find(
        (t) =>
          t.studentId === studentId && t.topicName.toLowerCase() === topicName.trim().toLowerCase(),
      ) ?? null
    );
  }

  async upsertTodoByTopic(
    task: Omit<LearningTodoTask, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<LearningTodoTask> {
    const existing = await this.findTodoByStudentAndTopic(task.studentId, task.topicName);
    const now = new Date().toISOString();
    const saved: LearningTodoTask = {
      ...task,
      id: existing?.id ?? `todo-${crypto.randomUUID().slice(0, 8)}`,
      previousExplanationsUsed:
        existing?.previousExplanationsUsed ?? task.previousExplanationsUsed ?? [],
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    this.todos.set(saved.id, saved);
    return saved;
  }

  async updateTodo(task: LearningTodoTask): Promise<LearningTodoTask> {
    const updated: LearningTodoTask = {
      ...task,
      updatedAt: new Date().toISOString(),
    };
    this.todos.set(updated.id, updated);
    return updated;
  }

  async getProfile(studentId: string): Promise<StudentAdaptiveProfile | null> {
    return this.profiles.get(studentId) ?? null;
  }

  async upsertProfile(profile: StudentAdaptiveProfile): Promise<StudentAdaptiveProfile> {
    const saved: StudentAdaptiveProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(profile.studentId, saved);
    return saved;
  }

  async savePendingReassessment(taskId: string, questions: RemedialQuestion[]): Promise<void> {
    this.pendingReassessments.set(taskId, questions);
  }

  async getPendingReassessment(taskId: string): Promise<RemedialQuestion[] | null> {
    return this.pendingReassessments.get(taskId) ?? null;
  }
}
