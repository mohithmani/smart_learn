import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('AI Lesson Workspace & Whiteboard API (/api/v1/lessons)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('starts lesson session, enforces ownership, validates whiteboard JSON, and saves snapshots/annotations', async () => {
    const app = createApp(env);
    const learnerA = signLearner('learner-les-a');
    const learnerB = signLearner('learner-les-b');

    const startRes = await request(app)
      .post('/api/v1/lessons/les-ts-1/sessions')
      .set('Authorization', `Bearer ${learnerA}`)
      .send({ courseId: 'course-ts-fullstack' });

    expect(startRes.status).toBe(200);
    const session = startRes.body.session;
    expect(session.objectives.length).toBeGreaterThan(0);
    expect(session.whiteboard.elements.length).toBeGreaterThan(0);

    // Ownership check
    const forbidden = await request(app)
      .get(`/api/v1/lessons/sessions/${session.id}`)
      .set('Authorization', `Bearer ${learnerB}`);
    expect(forbidden.status).toBe(403);

    // Save annotation & complete checkpoint 1
    const patchRes = await request(app)
      .patch(`/api/v1/lessons/sessions/${session.id}`)
      .set('Authorization', `Bearer ${learnerA}`)
      .send({
        note: 'Remember: Zod runs at runtime.',
        checkpointId: 'cp-1',
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.session.annotations).toHaveLength(1);
    expect(patchRes.body.session.checkpoints[0].completed).toBe(true);

    // Reject invalid/unsafe whiteboard payload (no executable code allowed)
    const badWb = await request(app)
      .post(`/api/v1/lessons/sessions/${session.id}/whiteboard`)
      .set('Authorization', `Bearer ${learnerA}`)
      .send({
        scene: {
          title: 'Bad',
          elements: [{ id: 'x', kind: 'script', code: 'alert(1)' }],
        },
      });
    expect(badWb.status).toBe(400);

    // Save valid whiteboard scene + snapshot
    const goodWb = await request(app)
      .post(`/api/v1/lessons/sessions/${session.id}/whiteboard`)
      .set('Authorization', `Bearer ${learnerA}`)
      .send({
        snapshotLabel: 'My Diagram v1',
        scene: {
          title: 'Updated Flow',
          width: 720,
          height: 300,
          elements: [
            { id: 'r1', kind: 'rect', x: 10, y: 10, width: 120, height: 50, label: 'API' },
            { id: 'eq1', kind: 'equation', x: 10, y: 100, expression: 'y = f(x)' },
          ],
        },
      });
    expect(goodWb.status).toBe(200);
    expect(goodWb.body.session.snapshots).toHaveLength(1);
    expect(goodWb.body.session.snapshots[0].label).toBe('My Diagram v1');
  });
});
