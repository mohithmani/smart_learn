import type {
  SaveVideoProgressInput,
  VideoAnalysisSummary,
  VideoLearningProgress,
  VideoTutorChatMessage,
} from '@focusly/shared';
import mongoose from 'mongoose';
import {
  VideoAnalysisCacheModel,
  VideoLearningProgressModel,
  type VideoLearningProgressDocument,
} from './videoTutor.model.js';

export interface VideoTutorRepository {
  getCachedAnalysis(videoId: string): Promise<VideoAnalysisSummary | null>;
  saveCachedAnalysis(analysis: VideoAnalysisSummary): Promise<VideoAnalysisSummary>;
  getProgress(userId: string, videoId: string): Promise<VideoLearningProgress>;
  saveProgress(
    userId: string,
    videoId: string,
    patch: SaveVideoProgressInput,
  ): Promise<VideoLearningProgress>;
  appendChatMessages(
    userId: string,
    videoId: string,
    messages: VideoTutorChatMessage[],
  ): Promise<VideoLearningProgress>;
}

function defaultProgress(userId: string, videoId: string): VideoLearningProgress {
  return {
    userId,
    videoId,
    lastTimestampSeconds: 0,
    durationSeconds: 0,
    completedTopicIds: [],
    chatHistory: [],
    updatedAt: new Date().toISOString(),
  };
}

function toProgress(doc: VideoLearningProgressDocument): VideoLearningProgress {
  return {
    userId: doc.userId,
    videoId: doc.videoId,
    lastTimestampSeconds: doc.lastTimestampSeconds ?? 0,
    durationSeconds: doc.durationSeconds ?? 0,
    completedTopicIds: doc.completedTopicIds ?? [],
    chatHistory: doc.chatHistory ?? [],
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export class InMemoryVideoTutorRepository implements VideoTutorRepository {
  private readonly analysisCache = new Map<string, VideoAnalysisSummary>();
  private readonly progressMap = new Map<string, VideoLearningProgress>();

  private key(userId: string, videoId: string): string {
    return `${userId}::${videoId}`;
  }

  async getCachedAnalysis(videoId: string): Promise<VideoAnalysisSummary | null> {
    if (mongoose.connection.readyState === 1) {
      const doc = await VideoAnalysisCacheModel.findOne({ videoId }).exec();
      if (doc) {
        return { ...doc.analysis, cached: true };
      }
    }
    const cached = this.analysisCache.get(videoId);
    return cached ? { ...cached, cached: true } : null;
  }

  async saveCachedAnalysis(analysis: VideoAnalysisSummary): Promise<VideoAnalysisSummary> {
    if (mongoose.connection.readyState === 1) {
      await VideoAnalysisCacheModel.findOneAndUpdate(
        { videoId: analysis.videoId },
        { $set: { analysis } },
        { upsert: true, new: true },
      ).exec();
    }
    this.analysisCache.set(analysis.videoId, analysis);
    return analysis;
  }

  async getProgress(userId: string, videoId: string): Promise<VideoLearningProgress> {
    if (mongoose.connection.readyState === 1) {
      const doc = await VideoLearningProgressModel.findOne({ userId, videoId }).exec();
      if (doc) return toProgress(doc);
    }
    return this.progressMap.get(this.key(userId, videoId)) ?? defaultProgress(userId, videoId);
  }

  async saveProgress(
    userId: string,
    videoId: string,
    patch: SaveVideoProgressInput,
  ): Promise<VideoLearningProgress> {
    const existing = await this.getProgress(userId, videoId);
    const next: VideoLearningProgress = {
      ...existing,
      lastTimestampSeconds:
        patch.lastTimestampSeconds !== undefined
          ? patch.lastTimestampSeconds
          : existing.lastTimestampSeconds,
      durationSeconds:
        patch.durationSeconds !== undefined ? patch.durationSeconds : existing.durationSeconds,
      completedTopicIds:
        patch.completedTopicIds !== undefined
          ? Array.from(new Set(patch.completedTopicIds))
          : existing.completedTopicIds,
      updatedAt: new Date().toISOString(),
    };

    if (mongoose.connection.readyState === 1) {
      const doc = await VideoLearningProgressModel.findOneAndUpdate(
        { userId, videoId },
        {
          $set: {
            lastTimestampSeconds: next.lastTimestampSeconds,
            durationSeconds: next.durationSeconds,
            completedTopicIds: next.completedTopicIds,
            chatHistory: next.chatHistory,
          },
        },
        { upsert: true, new: true },
      ).exec();
      return toProgress(doc);
    }

    this.progressMap.set(this.key(userId, videoId), next);
    return next;
  }

  async appendChatMessages(
    userId: string,
    videoId: string,
    messages: VideoTutorChatMessage[],
  ): Promise<VideoLearningProgress> {
    const existing = await this.getProgress(userId, videoId);
    const nextHistory = [...existing.chatHistory, ...messages].slice(-60);
    const next: VideoLearningProgress = {
      ...existing,
      chatHistory: nextHistory,
      updatedAt: new Date().toISOString(),
    };

    if (mongoose.connection.readyState === 1) {
      const doc = await VideoLearningProgressModel.findOneAndUpdate(
        { userId, videoId },
        {
          $set: {
            chatHistory: nextHistory,
          },
        },
        { upsert: true, new: true },
      ).exec();
      return toProgress(doc);
    }

    this.progressMap.set(this.key(userId, videoId), next);
    return next;
  }
}
