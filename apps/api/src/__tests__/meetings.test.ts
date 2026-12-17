import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { LiveKitAdapter } from '../adapters/meeting.adapter.js';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('Live Classes & Meetings API (/api/v1/meetings)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signUser(role: 'learner' | 'instructor', userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: [role] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('enforces instructor/mentor/admin RBAC for scheduling and recording consent for LiveKit join tokens', async () => {
    const app = createApp(env, {
      liveKitAdapter: new LiveKitAdapter(
        'wss://livekit.example.com',
        'lk-key',
        'lk-secret-min-length',
      ),
    });
    const learner = signUser('learner', 'learner-mtg-1');
    const instructor = signUser('instructor', 'inst-mtg-1');

    // Learner cannot schedule a meeting
    const denied = await request(app)
      .post('/api/v1/meetings')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        title: 'Unauthorized Class',
        scheduledAt: '2026-12-22T12:00:00.000Z',
      });
    expect(denied.status).toBe(403);

    // Instructor schedules a recorded LiveKit session
    const created = await request(app)
      .post('/api/v1/meetings')
      .set('Authorization', `Bearer ${instructor}`)
      .send({
        title: 'Live Architecture Review',
        provider: 'livekit',
        scheduledAt: '2026-12-22T12:00:00.000Z',
        recordingEnabled: true,
      });
    expect(created.status).toBe(201);
    const meetingId = created.body.meeting.id as string;

    // Joining a recorded session without consent is blocked
    const noConsent = await request(app)
      .post(`/api/v1/meetings/${meetingId}/join-token`)
      .set('Authorization', `Bearer ${learner}`)
      .send({ recordingConsent: false });
    expect(noConsent.status).toBe(403);

    // Joining with explicit consent issues short-lived LiveKit token
    const okJoin = await request(app)
      .post(`/api/v1/meetings/${meetingId}/join-token`)
      .set('Authorization', `Bearer ${learner}`)
      .send({ recordingConsent: true });
    expect(okJoin.status).toBe(200);
    expect(okJoin.body.provider).toBe('livekit');
    expect(okJoin.body.token).toBeTypeOf('string');
  });

  it('returns 501 boundary for unconfigured Google Meet REST API space creation', async () => {
    const app = createApp(env);
    const instructor = signUser('instructor', 'inst-mtg-2');

    const res = await request(app)
      .post('/api/v1/meetings/mtg-ts-office-hours/google-meet-space')
      .set('Authorization', `Bearer ${instructor}`);
    expect(res.status).toBe(501);
  });
});
