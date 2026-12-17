import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('Closed Beta Telemetry, Evaluation & Hallucination Review (/api/v1/telemetry)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signUser(role: 'learner' | 'admin', userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: [role] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('records beta KPI events, enforces admin RBAC on summary, and gates expansion on open hallucination flags', async () => {
    const app = createApp(env);
    const learner = signUser('learner', 'beta-learner-1');
    const admin = signUser('admin', 'beta-admin-1');

    // Record onboarding, diagnostic, lesson, mastery, AI latency/cost, and accessibility events
    const events = [
      { eventType: 'onboarding_started' },
      { eventType: 'onboarding_completed' },
      { eventType: 'diagnostic_completed', diagnosticReliable: true },
      { eventType: 'lesson_started', courseId: 'course-ts-fullstack' },
      { eventType: 'lesson_completed', courseId: 'course-ts-fullstack' },
      { eventType: 'mastery_updated', courseId: 'course-ts-fullstack', masteryDelta: 0.25 },
      { eventType: 'ai_tutor_turn', latencyMs: 420, estimatedCostUsd: 0.002 },
      { eventType: 'accessibility_check', accessibilityPassed: true },
    ];

    for (const payload of events) {
      const res = await request(app)
        .post('/api/v1/telemetry/events')
        .set('Authorization', `Bearer ${learner}`)
        .send(payload);
      expect(res.status).toBe(201);
    }

    // Flag an AI hallucination
    const flagRes = await request(app)
      .post('/api/v1/telemetry/ai-reviews')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        courseId: 'course-ts-fullstack',
        promptExcerpt: 'What is the default port of FOCUSLY API?',
        responseExcerpt: 'The default port is 9999.',
        reason: 'Incorrect default port stated without citation.',
      });
    expect(flagRes.status).toBe(201);
    const reviewId = flagRes.body.review.id as string;

    // Learner cannot read admin summary
    const forbiddenSummary = await request(app)
      .get('/api/v1/telemetry/admin/summary')
      .set('Authorization', `Bearer ${learner}`);
    expect(forbiddenSummary.status).toBe(403);

    // Admin sees open flag blocking expansion
    const openSummary = await request(app)
      .get('/api/v1/telemetry/admin/summary')
      .set('Authorization', `Bearer ${admin}`);
    expect(openSummary.status).toBe(200);
    expect(openSummary.body.summary.activeLearners).toBe(1);
    expect(openSummary.body.summary.openHallucinationFlags).toBe(1);
    expect(openSummary.body.summary.readyForExpansion).toBe(false);

    // Admin resolves hallucination flag
    const resolveRes = await request(app)
      .patch(`/api/v1/telemetry/admin/ai-reviews/${reviewId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({
        status: 'resolved',
        resolutionNotes: 'Added deployment env documentation to RAG index.',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.review.status).toBe('resolved');

    // Summary now marks readyForExpansion = true
    const readySummary = await request(app)
      .get('/api/v1/telemetry/admin/summary')
      .set('Authorization', `Bearer ${admin}`);
    expect(readySummary.status).toBe(200);
    expect(readySummary.body.summary.openHallucinationFlags).toBe(0);
    expect(readySummary.body.summary.readyForExpansion).toBe(true);
    expect(readySummary.body.summary.averageMasteryGain).toBe(0.25);
    expect(readySummary.body.summary.aiMedianLatencyMs).toBe(420);
  });
});
