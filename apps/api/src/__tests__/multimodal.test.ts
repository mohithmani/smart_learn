import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { AIProviderAdapter } from '../adapters/ai.adapter.js';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('Image, Document & Voice Support (/api/v1/uploads, /images, /voice)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signUser(role: 'learner' | 'admin', userId = 'u-mm-1') {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: [role] },
      env.JWT_ACCESS_SECRET,
    );
  }

  const mockVisionAdapter: AIProviderAdapter = {
    id: 'ollama-gemma',
    model: 'gemma3:4b',
    isConfigured: () => true,
    generate: async () => ({
      provider: 'ollama-gemma',
      model: 'gemma3:4b',
      rawText: 'Transcribed equation: x^2 + 2x + 1 = (x + 1)^2',
    }),
  };

  it('validates MIME/size on presign, blocks infected uploads, and preserves handwriting uncertainty', async () => {
    const app = createApp(env, { aiProviderAdapter: mockVisionAdapter });
    const learner = signUser('learner', 'learner-mm-1');
    const otherLearner = signUser('learner', 'learner-mm-2');
    const admin = signUser('admin', 'admin-mm');

    // Reject disallowed MIME type
    const badMime = await request(app)
      .post('/api/v1/uploads/presign')
      .set('Authorization', `Bearer ${learner}`)
      .send({ fileName: 'script.sh', mimeType: 'text/x-shellscript', sizeBytes: 500 });
    expect(badMime.status).toBe(400);

    // Valid presign
    const presignRes = await request(app)
      .post('/api/v1/uploads/presign')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        fileName: 'handwritten-algebra.png',
        mimeType: 'image/png',
        sizeBytes: 2048,
        purpose: 'study_image',
      });
    expect(presignRes.status).toBe(201);
    const uploadId = presignRes.body.upload.uploadId as string;
    expect(presignRes.body.upload.retentionDays).toBe(30);

    // Ownership check on /images/ask
    const forbiddenOwner = await request(app)
      .post('/api/v1/images/ask')
      .set('Authorization', `Bearer ${otherLearner}`)
      .send({
        uploadId,
        mode: 'handwriting',
        question: 'Solve this',
        consentToAiProcessing: true,
      });
    expect(forbiddenOwner.status).toBe(403);

    // Handwriting mode preserves uncertainty
    const hwRes = await request(app)
      .post('/api/v1/images/ask')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        uploadId,
        mode: 'handwriting',
        question: 'Factor this expression',
        consentToAiProcessing: true,
      });
    expect(hwRes.status).toBe(200);
    expect(hwRes.body.confidence).toBe('low');
    expect(hwRes.body.uncertaintyNotice).toContain('Handwriting recognition may be uncertain');

    // Infected file blocked
    await request(app)
      .patch(`/api/v1/uploads/${uploadId}/scan`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ status: 'infected' });

    const infectedRes = await request(app)
      .post('/api/v1/images/ask')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        uploadId,
        mode: 'vision',
        question: 'Read this',
        consentToAiProcessing: true,
      });
    expect(infectedRes.status).toBe(403);
  });

  it('requires explicit microphone consent for STT and exposes 501 boundary when voice provider is unconfigured', async () => {
    const app = createApp(env);
    const learner = signUser('learner');

    const noConsent = await request(app)
      .post('/api/v1/voice/transcribe')
      .set('Authorization', `Bearer ${learner}`)
      .send({ language: 'es', microphoneConsent: false });
    expect(noConsent.status).toBe(403);

    const unconfigured = await request(app)
      .post('/api/v1/voice/transcribe')
      .set('Authorization', `Bearer ${learner}`)
      .send({ language: 'es', microphoneConsent: true });
    expect(unconfigured.status).toBe(501);
  });
});
