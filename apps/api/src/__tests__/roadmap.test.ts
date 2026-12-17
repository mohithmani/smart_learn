import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryCatalogueRepository } from '../modules/catalogue/catalogue.repository.js';
import { InMemoryMasteryRepository } from '../modules/mastery/mastery.repository.js';
import { InMemoryRoadmapRepository } from '../modules/roadmaps/roadmap.repository.js';

describe('Personalized Roadmap Engine API (/api/v1/roadmaps)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function setupApp() {
    return createApp(env, {
      catalogueRepository: new InMemoryCatalogueRepository(),
      masteryRepository: new InMemoryMasteryRepository(),
      roadmapRepository: new InMemoryRoadmapRepository(),
    });
  }

  function signLearner(userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('generates dependency-aware roadmap, enforces prerequisites & ownership, and preserves progress across versions', async () => {
    const app = setupApp();
    const learnerA = signLearner('learner-rm-a');
    const learnerB = signLearner('learner-rm-b');

    // 1. Generate v1 roadmap
    const genRes = await request(app)
      .post('/api/v1/roadmaps/generate')
      .set('Authorization', `Bearer ${learnerA}`)
      .send({
        courseId: 'course-ts-fullstack',
        goal: 'Build production TypeScript APIs',
        weeklyHours: 6,
      });

    expect(genRes.status).toBe(201);
    const rmV1 = genRes.body.roadmap;
    expect(rmV1.version).toBe(1);
    expect(rmV1.items.length).toBe(6); // 3 concepts + practice + project + milestone

    const firstItem = rmV1.items[0];
    const secondItem = rmV1.items[1];

    // 2. Ownership check: Learner B cannot patch Learner A's roadmap
    const forbidden = await request(app)
      .patch(`/api/v1/roadmaps/${rmV1.id}/items/${firstItem.id}`)
      .set('Authorization', `Bearer ${learnerB}`)
      .send({ status: 'completed' });
    expect(forbidden.status).toBe(403);

    // 3. Deterministic prerequisite enforcement: cannot complete item 2 before item 1
    const prereqBlock = await request(app)
      .patch(`/api/v1/roadmaps/${rmV1.id}/items/${secondItem.id}`)
      .set('Authorization', `Bearer ${learnerA}`)
      .send({ status: 'completed' });
    expect(prereqBlock.status).toBe(400);

    // 4. Complete item 1
    const completeFirst = await request(app)
      .patch(`/api/v1/roadmaps/${rmV1.id}/items/${firstItem.id}`)
      .set('Authorization', `Bearer ${learnerA}`)
      .send({ status: 'completed' });
    expect(completeFirst.status).toBe(200);
    expect(completeFirst.body.roadmap.items[0].status).toBe('completed');

    // 5. Edit goal & pace -> creates v2 while preserving completed item 1
    const regenRes = await request(app)
      .post('/api/v1/roadmaps/generate')
      .set('Authorization', `Bearer ${learnerA}`)
      .send({
        courseId: 'course-ts-fullstack',
        goal: 'Master TypeScript + Zod + RBAC',
        weeklyHours: 12,
      });
    expect(regenRes.status).toBe(201);
    expect(regenRes.body.roadmap.version).toBe(2);
    expect(regenRes.body.roadmap.items[0].status).toBe('completed');

    // 6. GET /roadmaps/me returns active v2 + history
    const meRes = await request(app)
      .get('/api/v1/roadmaps/me')
      .set('Authorization', `Bearer ${learnerA}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.active.version).toBe(2);
    expect(meRes.body.history).toHaveLength(2);
  });
});
