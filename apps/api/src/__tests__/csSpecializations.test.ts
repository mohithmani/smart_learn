import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryLearnerProfileRepository } from '../modules/learner-profiles/learnerProfile.repository.js';

describe('Computer Science Specializations & 5-Level Syllabus API', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId = 'cs-learner-1') {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('lists all 4 CS specializations and exposes complete 5-level common syllabuses publicly', async () => {
    const app = createApp(env);

    const listRes = await request(app).get('/api/v1/catalog/cs-specializations');
    expect(listRes.status).toBe(200);
    expect(listRes.body.specializations).toHaveLength(4);
    expect(
      listRes.body.specializations.map((s: { specializationId: string }) => s.specializationId),
    ).toEqual(['spec-cs-mern', 'spec-cs-aiml', 'spec-cs-cloud-devops', 'spec-cs-cybersecurity']);

    for (const specId of [
      'spec-cs-mern',
      'spec-cs-aiml',
      'spec-cs-cloud-devops',
      'spec-cs-cybersecurity',
    ]) {
      const sylRes = await request(app).get(`/api/v1/catalog/specializations/${specId}/syllabus`);
      expect(sylRes.status).toBe(200);
      expect(sylRes.body.syllabus.levels).toHaveLength(5);
      expect(sylRes.body.syllabus.levels.map((l: { level: number }) => l.level)).toEqual([
        1, 2, 3, 4, 5,
      ]);
    }
  });

  it('stores specialization in profile, assesses baseline knowledge, generates personalized roadmap, and updates recommendations on topic completion', async () => {
    const app = createApp(env, {
      learnerProfileRepository: new InMemoryLearnerProfileRepository(),
    });
    const token = signLearner('cs-learner-42');

    // Before enrolling, progress shows no fake completions (all upcoming)
    const initialProgress = await request(app)
      .get('/api/v1/catalog/specializations/spec-cs-mern/progress')
      .set('Authorization', `Bearer ${token}`);
    expect(initialProgress.status).toBe(200);
    expect(initialProgress.body.topicStatuses['mern-html-css']).toBe('upcoming');
    expect(initialProgress.body.roadmap).toBeNull();

    // Enroll with baseline self-assessment
    const enrollRes = await request(app)
      .post('/api/v1/catalog/specializations/spec-cs-mern/enroll')
      .set('Authorization', `Bearer ${token}`)
      .send({
        weeklyHours: 10,
        answers: {
          'mern-html-css': 'confident',
          'mern-js-fundamentals': 'basic',
        },
      });
    expect(enrollRes.status).toBe(200);
    expect(enrollRes.body.profile.streamId).toBe('stream-computer-science');
    expect(enrollRes.body.profile.specializationId).toBe('spec-cs-mern');
    expect(enrollRes.body.roadmap.courseId).toBe('spec-cs-mern');
    expect(enrollRes.body.topicStatuses['mern-html-css']).toBe('completed');
    expect(enrollRes.body.topicStatuses['mern-js-fundamentals']).toBe('ongoing');
    expect(enrollRes.body.recommendedNext.length).toBeGreaterThan(0);

    // Complete next topic and verify mastery + recommendations update
    const completeRes = await request(app)
      .post('/api/v1/catalog/specializations/spec-cs-mern/topics/mern-js-fundamentals/complete')
      .set('Authorization', `Bearer ${token}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.topicStatuses['mern-js-fundamentals']).toBe('completed');
    const nextIds = completeRes.body.recommendedNext.map((r: { topicId: string }) => r.topicId);
    expect(nextIds).toContain('mern-typescript');
  });
});
