import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryAuthRepository } from '../modules/auth/auth.repository.js';
import { InMemoryCatalogueRepository } from '../modules/catalogue/catalogue.repository.js';

describe('Course & Career Catalogue + Admin CRUD API', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function setupApp() {
    return createApp(env, {
      authRepository: new InMemoryAuthRepository(),
      catalogueRepository: new InMemoryCatalogueRepository(),
    });
  }

  function signToken(role: 'learner' | 'admin', userId = 'user-1') {
    return jwt.sign(
      { sub: userId, email: `${role}@example.com`, roles: [role] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('filters published courses by search, stream, and standalone flag', async () => {
    const app = setupApp();

    const allRes = await request(app).get('/api/v1/catalog/courses');
    expect(allRes.status).toBe(200);
    expect(allRes.body.courses.length).toBeGreaterThanOrEqual(3);

    const standaloneRes = await request(app).get('/api/v1/catalog/courses?standalone=true');
    expect(standaloneRes.status).toBe(200);
    expect(standaloneRes.body.courses.every((c: { isStandalone: boolean }) => c.isStandalone)).toBe(
      true,
    );

    const searchRes = await request(app).get('/api/v1/catalog/courses?q=TypeScript');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.courses[0].slug).toBe('full-stack-typescript-api');
  });

  it('allows authenticated learners to enrol in published courses', async () => {
    const app = setupApp();
    const learnerToken = signToken('learner', 'learner-42');

    const unauth = await request(app).post('/api/v1/catalog/courses/course-ts-fullstack/enrol');
    expect(unauth.status).toBe(401);

    const enrolRes = await request(app)
      .post('/api/v1/catalog/courses/course-ts-fullstack/enrol')
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(enrolRes.status).toBe(201);
    expect(enrolRes.body.enrolment.courseId).toBe('course-ts-fullstack');

    const listRes = await request(app)
      .get('/api/v1/catalog/enrolments/me')
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.enrolments).toHaveLength(1);

    const cancelRes = await request(app)
      .delete('/api/v1/catalog/courses/course-ts-fullstack/enrol')
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.cancelled).toBe(true);

    const afterCancel = await request(app)
      .get('/api/v1/catalog/enrolments/me')
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(afterCancel.status).toBe(200);
    expect(afterCancel.body.enrolments).toHaveLength(0);
  });

  it('enforces admin RBAC for catalogue CRUD and records audit logs', async () => {
    const app = setupApp();
    const learnerToken = signToken('learner', 'learner-1');
    const adminToken = signToken('admin', 'admin-1');

    const forbidden = await request(app)
      .post('/api/v1/admin/catalog/courses')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        title: 'Blocked Course',
        slug: 'blocked-course',
        summary: 'Should not be created by learner',
      });
    expect(forbidden.status).toBe(403);

    // Admin creates a draft course (not visible to learners yet)
    const draftRes = await request(app)
      .post('/api/v1/admin/catalog/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Community Health Informatics',
        slug: 'community-health-informatics',
        summary: 'Data literacy and regional health systems for nursing students.',
        streamId: 'stream-nursing',
        isStandalone: true,
        publishingState: 'draft',
        region: 'East Africa',
        currency: 'KES',
        source: 'Regional Nursing Board Reference',
      });
    expect(draftRes.status).toBe(201);
    const courseId = draftRes.body.course.id as string;

    // Draft is hidden from public learner endpoint
    const publicCheck = await request(app).get(`/api/v1/catalog/courses/${courseId}`);
    expect(publicCheck.status).toBe(404);

    // Admin publishes course
    const publishRes = await request(app)
      .patch(`/api/v1/admin/catalog/courses/${courseId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ publishingState: 'published' });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.course.publishingState).toBe('published');

    // Now visible to learners
    const visibleRes = await request(app).get(`/api/v1/catalog/courses/${courseId}`);
    expect(visibleRes.status).toBe(200);
    expect(visibleRes.body.course.region).toBe('East Africa');

    // Audit log recorded
    const auditRes = await request(app)
      .get('/api/v1/admin/audit')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.logs.length).toBeGreaterThanOrEqual(2);
  });
});
