import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('Assessment, Projects & Adaptive Feedback (/api/v1/submissions, /progress)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signUser(role: 'learner' | 'instructor', userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: [role] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('evaluates coding/project submissions, updates mastery post-evaluation, and supports appeal/review', async () => {
    const app = createApp(env);
    const learner = signUser('learner', 'learner-sub-1');
    const otherLearner = signUser('learner', 'learner-sub-2');
    const instructor = signUser('instructor', 'inst-sub-1');

    // Submit partial coding task
    const subRes = await request(app)
      .post('/api/v1/submissions')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        projectId: 'proj-zod-api',
        mode: 'coding_task',
        content: 'const s = z.object({ name: z.string() });',
      });

    expect(subRes.status).toBe(201);
    const submission = subRes.body.submission;
    expect(submission.score).toBe(2);
    expect(submission.maxScore).toBe(6);
    expect(submission.feedback).toContain('Actionable next step');

    // Progress endpoint reflects post-evaluation mastery & spaced practice due
    const progressRes = await request(app)
      .get('/api/v1/progress/me')
      .set('Authorization', `Bearer ${learner}`);
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.progress.completedSubmissions).toBe(1);
    expect(progressRes.body.progress.spacedPracticeDue.length).toBeGreaterThan(0);

    // Other learner cannot appeal
    const forbiddenAppeal = await request(app)
      .post(`/api/v1/submissions/${submission.id}/appeal`)
      .set('Authorization', `Bearer ${otherLearner}`)
      .send({ reason: 'Not mine' });
    expect(forbiddenAppeal.status).toBe(403);

    // Owner appeals
    const appealRes = await request(app)
      .post(`/api/v1/submissions/${submission.id}/appeal`)
      .set('Authorization', `Bearer ${learner}`)
      .send({ reason: 'I handled validation in middleware.' });
    expect(appealRes.status).toBe(200);
    expect(appealRes.body.submission.status).toBe('appeal_requested');

    // Learner cannot self-review
    const forbiddenReview = await request(app)
      .patch(`/api/v1/submissions/${submission.id}/review`)
      .set('Authorization', `Bearer ${learner}`)
      .send({
        adjustedScore: 6,
        reviewerFeedback: 'Self-approved',
        resolution: 'adjusted',
      });
    expect(forbiddenReview.status).toBe(403);

    // Instructor reviews & adjusts score
    const reviewRes = await request(app)
      .patch(`/api/v1/submissions/${submission.id}/review`)
      .set('Authorization', `Bearer ${instructor}`)
      .send({
        adjustedScore: 5,
        reviewerFeedback: 'Good middleware structure; minor error message detail.',
        resolution: 'adjusted',
      });
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.submission.status).toBe('reviewed');
    expect(reviewRes.body.submission.score).toBe(5);
  });
});
