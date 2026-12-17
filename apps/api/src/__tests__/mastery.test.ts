import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryAssessmentRepository } from '../modules/assessments/assessment.repository.js';
import { InMemoryMasteryRepository } from '../modules/mastery/mastery.repository.js';

describe('Learner Knowledge Model & Mastery API (/api/v1/learners/me/mastery)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function setupApp() {
    return createApp(env, {
      assessmentRepository: new InMemoryAssessmentRepository(),
      masteryRepository: new InMemoryMasteryRepository(),
    });
  }

  function signLearner(userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('derives concept mastery from scored diagnostic attempts and supports reassessment requests', async () => {
    const app = setupApp();
    const learnerToken = signLearner('learner-mastery-1');

    // Start & submit diagnostic
    const startRes = await request(app)
      .post('/api/v1/assessments/diagnostic')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ courseId: 'course-ts-fullstack' });

    const assessmentId = startRes.body.assessment.id as string;

    await request(app)
      .post(`/api/v1/assessments/${assessmentId}/attempts`)
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        answers: [
          { questionId: 'q-ts-easy-1', selectedOptionId: 'a' },
          { questionId: 'q-ts-med-1', selectedOptionId: 'b' },
          { questionId: 'q-ts-diff-1', textAnswer: 'HttpOnly protects against XSS.' },
        ],
      });

    // Fetch derived mastery records
    const masteryRes = await request(app)
      .get('/api/v1/learners/me/mastery')
      .set('Authorization', `Bearer ${learnerToken}`);

    expect(masteryRes.status).toBe(200);
    expect(masteryRes.body.mastery).toHaveLength(3);

    const zodConcept = masteryRes.body.mastery.find(
      (m: { conceptId: string }) => m.conceptId === 'concept-zod-validation',
    );
    expect(zodConcept.masteryScore).toBe(0);
    expect(zodConcept.trend).toBe('initial');
    expect(zodConcept.recommendationReason).toContain('Recommended:');
    expect(zodConcept.evidence).toHaveLength(1);

    // Request reassessment for a concept
    const reassessRes = await request(app)
      .post('/api/v1/learners/me/mastery/concept-rest-auth/reassess-request')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ reason: 'My answer implicitly addressed token lifecycle.' });

    expect(reassessRes.status).toBe(200);
    expect(reassessRes.body.mastery.reassessmentRequested).toBe(true);
  });
});
