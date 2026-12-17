import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryAssessmentRepository } from '../modules/assessments/assessment.repository.js';

describe('Baseline Knowledge Assessment API (/api/v1/assessments)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function setupApp() {
    return createApp(env, {
      assessmentRepository: new InMemoryAssessmentRepository(),
    });
  }

  function signToken(role: 'learner' | 'instructor', userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: [role] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('starts diagnostic without exposing answer keys, enforces ownership, and scores hybrid attempt', async () => {
    const app = setupApp();
    const learnerA = signToken('learner', 'learner-a');
    const learnerB = signToken('learner', 'learner-b');

    const startRes = await request(app)
      .post('/api/v1/assessments/diagnostic')
      .set('Authorization', `Bearer ${learnerA}`)
      .send({ courseId: 'course-ts-fullstack' });

    expect(startRes.status).toBe(201);
    const assessment = startRes.body.assessment;
    expect(assessment.questions).toHaveLength(3);
    expect(assessment.questions.map((q: { difficulty: string }) => q.difficulty)).toEqual([
      'easy',
      'medium',
      'difficult',
    ]);
    // Answer keys must NEVER be leaked
    expect(assessment.questions[0].correctOptionId).toBeUndefined();

    // Ownership check: Learner B cannot read Learner A's assessment
    const forbiddenGet = await request(app)
      .get(`/api/v1/assessments/${assessment.id}`)
      .set('Authorization', `Bearer ${learnerB}`);
    expect(forbiddenGet.status).toBe(403);

    // Submit hybrid attempt (2 MCQ + 1 rubric short answer)
    const submitRes = await request(app)
      .post(`/api/v1/assessments/${assessment.id}/attempts`)
      .set('Authorization', `Bearer ${learnerA}`)
      .send({
        answers: [
          { questionId: 'q-ts-easy-1', selectedOptionId: 'a' },
          { questionId: 'q-ts-med-1', selectedOptionId: 'b' }, // wrong
          {
            questionId: 'q-ts-diff-1',
            textAnswer:
              'HttpOnly prevents XSS scripts from reading tokens and rotation limits reuse.',
          },
        ],
      });

    expect(submitRes.status).toBe(201);
    const attempt = submitRes.body.attempt;
    expect(attempt.totalScore).toBe(5); // 1 + 0 + 4
    expect(attempt.maxScore).toBe(6);
    expect(attempt.conceptBreakdown).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ conceptId: 'concept-ts-types', level: 'strength' }),
        expect.objectContaining({ conceptId: 'concept-zod-validation', level: 'gap' }),
        expect.objectContaining({ conceptId: 'concept-rest-auth', level: 'strength' }),
      ]),
    );
  });

  it('restricts question bank creation to instructors and admins', async () => {
    const app = setupApp();
    const learner = signToken('learner', 'learner-1');
    const instructor = signToken('instructor', 'inst-1');

    const denied = await request(app)
      .post('/api/v1/assessments/questions')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        courseId: 'course-ts-fullstack',
        conceptId: 'concept-ts-types',
        conceptName: 'TypeScript Strict Modeling',
        difficulty: 'easy',
        type: 'mcq',
        prompt: 'Sample question?',
        explanation: 'Sample explanation',
      });
    expect(denied.status).toBe(403);

    const allowed = await request(app)
      .post('/api/v1/assessments/questions')
      .set('Authorization', `Bearer ${instructor}`)
      .send({
        courseId: 'course-ts-fullstack',
        conceptId: 'concept-ts-types',
        conceptName: 'TypeScript Strict Modeling',
        difficulty: 'easy',
        type: 'mcq',
        prompt: 'What does `unknown` require before use?',
        options: [
          { id: 'a', text: 'Type narrowing' },
          { id: 'b', text: 'Nothing' },
        ],
        correctOptionId: 'a',
        explanation: 'unknown forces type narrowing before property access.',
      });
    expect(allowed.status).toBe(201);
  });
});
