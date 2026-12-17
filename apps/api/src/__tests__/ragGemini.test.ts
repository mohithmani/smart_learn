import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { AIProviderAdapter } from '../adapters/ai.adapter.js';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { redactSensitiveData } from '../modules/ai-gateway/redaction.js';

describe('Gemini Cloud Fallback & RAG Grounding (/api/v1/resources, /api/v1/tutor)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signUser(role: 'learner' | 'admin', userId = 'u-rag-1') {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: [role] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('redacts emails, phones, and bearer tokens before external cloud calls', () => {
    const clean = redactSensitiveData(
      'Contact learner@example.com or +1-555-234-5678 with Bearer abc.def.ghi',
    );
    expect(clean).not.toContain('learner@example.com');
    expect(clean).not.toContain('555-234-5678');
    expect(clean).not.toContain('abc.def.ghi');
    expect(clean).toContain('[REDACTED_EMAIL]');
  });

  it('retrieves approved RAG sources with citations and falls back to Gemini only with explicit opt-in', async () => {
    let seenCloudPrompt = '';
    const offlineLocal: AIProviderAdapter = {
      id: 'ollama-gemma',
      model: 'gemma3:4b',
      isConfigured: () => true,
      generate: async () => {
        throw new Error('Ollama offline');
      },
    };
    const mockGemini: AIProviderAdapter = {
      id: 'gemini',
      model: 'gemini-2.0-flash',
      isConfigured: () => true,
      generate: async (req) => {
        seenCloudPrompt = req.userPrompt;
        return {
          provider: 'gemini',
          model: 'gemini-2.0-flash',
          rawText: JSON.stringify({
            answer: 'Zod validates incoming JSON payloads at runtime.',
            confidence: 'high',
            limitations: 'Grounded in Zod docs.',
            nextAction: 'Review Zod schema examples.',
            citations: [],
          }),
        };
      },
    };

    const app = createApp(env, {
      aiProviderAdapter: offlineLocal,
      geminiAdapter: mockGemini,
    });
    const learner = signUser('learner');

    // Without allowExternalCloud, offline local returns 503
    const blockedCloud = await request(app)
      .post('/api/v1/tutor/messages')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        task: 'tutor',
        courseId: 'course-ts-fullstack',
        question: 'How does Zod schema validation work? Email me at test@example.com',
        consentToAiProcessing: true,
        allowExternalCloud: false,
      });
    expect(blockedCloud.status).toBe(503);

    // With allowExternalCloud: true, routes to Gemini fallback with PII redacted & RAG citations merged
    const okCloud = await request(app)
      .post('/api/v1/tutor/messages')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        task: 'tutor',
        courseId: 'course-ts-fullstack',
        question: 'How does Zod schema validation work? Email me at test@example.com',
        consentToAiProcessing: true,
        allowExternalCloud: true,
      });
    expect(okCloud.status).toBe(200);
    expect(okCloud.body.provider).toBe('gemini');
    expect(seenCloudPrompt).toContain('[REDACTED_EMAIL]');
    expect(okCloud.body.output.citations.length).toBeGreaterThan(0);
    expect(okCloud.body.output.citations[0].url).toContain('https://');
  });

  it('searches approved RAG resources and allows admin ingestion', async () => {
    const app = createApp(env);
    const learner = signUser('learner');
    const admin = signUser('admin', 'admin-rag');

    const searchRes = await request(app)
      .get('/api/v1/resources/search?q=Zod+validation')
      .set('Authorization', `Bearer ${learner}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.results.length).toBeGreaterThan(0);
    expect(searchRes.body.results[0].publisher).toBe('Zod Official Documentation');

    const ingestRes = await request(app)
      .post('/api/v1/resources/admin')
      .set('Authorization', `Bearer ${admin}`)
      .send({
        title: 'MDN Web Docs — HTTP Cookies',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies',
        publisher: 'Mozilla MDN',
        excerpt: 'HttpOnly cookies are inaccessible to JavaScript Document.cookie API.',
        courseId: 'course-ts-fullstack',
        approved: true,
      });
    expect(ingestRes.status).toBe(201);
  });
});
