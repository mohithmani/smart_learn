import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('YouTube Learning Integration API (/api/v1/videos)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId = 'learner-vid-1') {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('searches curated videos and reports unconfigured live YouTube status', async () => {
    const app = createApp(env);
    const token = signLearner();

    const res = await request(app)
      .get('/api/v1/videos/search?q=TypeScript')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.videos).toHaveLength(1);
    expect(res.body.videos[0].videoId).toBe('BwuLxPH8IDs');
    expect(res.body.liveYouTubeStatus).toBe('not_configured');
  });

  it('answers timestamp-aware questions using authorized transcripts when available', async () => {
    const app = createApp(env);
    const token = signLearner();

    const res = await request(app)
      .post('/api/v1/videos/BwuLxPH8IDs/analyze')
      .set('Authorization', `Bearer ${token}`)
      .send({
        timestampSeconds: 120,
        question: 'How does Zod infer TypeScript types?',
      });

    expect(res.status).toBe(200);
    expect(res.body.transcriptUsed).toBe(true);
    expect(res.body.transcriptProvenance).toBe('creator_provided');
    expect(res.body.citations[0].timestampLabel).toBe('02:00');
    expect(res.body.answer).toContain('z.infer');
  });

  it('falls back to permitted metadata and learner notes when no authorized transcript exists', async () => {
    const app = createApp(env);
    const token = signLearner();

    const res = await request(app)
      .post('/api/v1/videos/dQw4w9WgXcQ/analyze')
      .set('Authorization', `Bearer ${token}`)
      .send({
        timestampSeconds: 75,
        question: 'When should hand hygiene happen?',
        learnerNotes: 'Speaker highlighted WHO Five Moments before patient contact.',
      });

    expect(res.status).toBe(200);
    expect(res.body.transcriptUsed).toBe(false);
    expect(res.body.transcriptProvenance).toBe('none');
    expect(res.body.answer).toContain('WHO Five Moments');
  });

  it('generates and caches video summary/timeline when transcript exists, refuses to invent for unavailable transcripts, and persists progress + tutor chat', async () => {
    const app = createApp(env);
    const token = signLearner('learner-yt-tutor');

    // 1. Authorized transcript -> structured summary + topic timestamps, cached on 2nd call
    const firstSummary = await request(app)
      .get('/api/v1/videos/BwuLxPH8IDs/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(firstSummary.status).toBe(200);
    expect(firstSummary.body.analysis.transcriptAvailable).toBe(true);
    expect(firstSummary.body.analysis.topics.length).toBeGreaterThan(0);
    expect(firstSummary.body.analysis.cached).toBe(false);

    const cachedSummary = await request(app)
      .get('/api/v1/videos/BwuLxPH8IDs/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(cachedSummary.status).toBe(200);
    expect(cachedSummary.body.analysis.cached).toBe(true);

    // 2. Unavailable transcript -> never invents timestamps or summaries
    const noTranscript = await request(app)
      .get('/api/v1/videos/dQw4w9WgXcQ/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(noTranscript.status).toBe(200);
    expect(noTranscript.body.analysis.transcriptAvailable).toBe(false);
    expect(noTranscript.body.analysis.summary).toBeNull();
    expect(noTranscript.body.analysis.topics).toEqual([]);

    // 3. Save & resume playback progress + completed topics
    const saveProg = await request(app)
      .put('/api/v1/videos/BwuLxPH8IDs/progress')
      .set('Authorization', `Bearer ${token}`)
      .send({
        lastTimestampSeconds: 145,
        durationSeconds: 360,
        completedTopicIds: ['topic-1'],
      });
    expect(saveProg.status).toBe(200);
    expect(saveProg.body.progress.lastTimestampSeconds).toBe(145);
    expect(saveProg.body.progress.completedTopicIds).toEqual(['topic-1']);

    // 4. Ask YouTube AI Tutor (Explain Current Moment + Simpler) & verify chatHistory persistence
    const tutorRes = await request(app)
      .post('/api/v1/videos/BwuLxPH8IDs/tutor')
      .set('Authorization', `Bearer ${token}`)
      .send({
        timestampSeconds: 145,
        question: 'Explain what is happening right now.',
        mode: 'explain_current_moment',
        selectedTopicTitle: 'Zod Schema Validation',
      });
    expect(tutorRes.status).toBe(200);
    expect(tutorRes.body.message.timestampLabel).toBe('02:25');
    expect(tutorRes.body.progress.chatHistory).toHaveLength(2);

    const reloadProg = await request(app)
      .get('/api/v1/videos/BwuLxPH8IDs/progress')
      .set('Authorization', `Bearer ${token}`);
    expect(reloadProg.status).toBe(200);
    expect(reloadProg.body.progress.lastTimestampSeconds).toBe(145);
    expect(reloadProg.body.progress.chatHistory).toHaveLength(2);

    // 5. Analyze YouTube URL (valid curated transcript, unavailable transcript, invalid URL)
    const analyzeValid = await request(app)
      .post('/api/v1/videos/analyze-url')
      .set('Authorization', `Bearer ${token}`)
      .send({ youtubeUrl: 'https://www.youtube.com/watch?v=BwuLxPH8IDs' });
    expect(analyzeValid.status).toBe(200);
    expect(analyzeValid.body.videoId).toBe('BwuLxPH8IDs');
    expect(analyzeValid.body.analysis.transcriptAvailable).toBe(true);
    expect(analyzeValid.body.analysis.overview).toBeTruthy();
    expect(analyzeValid.body.analysis.topics.length).toBeGreaterThan(0);
    expect(analyzeValid.body.analysis.processingSteps.length).toBeGreaterThan(0);

    const analyzeUnavailable = await request(app)
      .post('/api/v1/videos/analyze-url')
      .set('Authorization', `Bearer ${token}`)
      .send({ youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ' });
    expect(analyzeUnavailable.status).toBe(200);
    expect(analyzeUnavailable.body.videoId).toBe('dQw4w9WgXcQ');
    expect(analyzeUnavailable.body.analysis.transcriptAvailable).toBe(false);
    expect(analyzeUnavailable.body.analysis.topics).toEqual([]);
    expect(analyzeUnavailable.body.analysis.processingSteps.length).toBeGreaterThan(0);

    const analyzeInvalid = await request(app)
      .post('/api/v1/videos/analyze-url')
      .set('Authorization', `Bearer ${token}`)
      .send({ youtubeUrl: 'https://example.com/not-youtube' });
    expect(analyzeInvalid.status).toBe(400);
  });
});
