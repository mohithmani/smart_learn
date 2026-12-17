import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { AIProviderAdapter } from '../adapters/ai.adapter.js';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('Task 2: Weak-Topic Detection, Personalised To-Do, Adaptive Teaching & Reassessment (Java OOP)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId = 'remedial-java-1') {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('connects Task 1 Java OOP results to To-Do generation, adaptive Gemma teaching, reassessment comparison, and profile updates', async () => {
    const seenTeachingPrompts: string[] = [];

    const mockGemma: AIProviderAdapter = {
      id: 'ollama-gemma',
      model: 'gemma3:4b',
      isConfigured: () => true,
      generate: async (req) => {
        if (req.task === 'grading_rubric') {
          const parsed = JSON.parse(req.userPrompt) as { concept: string };
          const mastered =
            parsed.concept === 'Classes and Objects' || parsed.concept === 'Constructors';
          return {
            provider: 'ollama-gemma',
            model: 'gemma3:4b',
            rawText: JSON.stringify({
              score: mastered ? 1 : 0.2,
              explanation: mastered ? 'Well understood.' : `Needs revision on ${parsed.concept}.`,
              misconception: mastered ? undefined : `Weak on ${parsed.concept}`,
            }),
          };
        }
        if (req.task === 'explanation') {
          seenTeachingPrompts.push(req.userPrompt);
          return {
            provider: 'ollama-gemma',
            model: 'gemma3:4b',
            rawText: JSON.stringify({
              explanation: `Simple step-by-step explanation #${seenTeachingPrompts.length} for Inheritance.`,
              realWorldAnalogy: 'A Child Bicycle inherits wheels from a Vehicle blueprint.',
              practicalExample: 'class Car extends Vehicle { void honk() {} }',
              checkQuestion: 'Why does Car extend Vehicle instead of rewriting wheel code?',
            }),
          };
        }
        return {
          provider: 'ollama-gemma',
          model: 'gemma3:4b',
          rawText: JSON.stringify({ questions: [] }),
        };
      },
    };

    const app = createApp(env, { aiProviderAdapter: mockGemma });
    const token = signLearner('java-remedial-user');

    // 1. Start & complete Java OOP lesson
    const lessonRes = await request(app)
      .post('/api/v1/lessons/les-java-oop/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: 'course-ts-fullstack' });
    expect(lessonRes.status).toBe(200);
    const sessionId = lessonRes.body.session.id as string;

    await request(app)
      .post(`/api/v1/lessons/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${token}`);

    // 2. Generate & submit Task 1 assessment where Inheritance, Polymorphism, Abstraction are weak
    const genRes = await request(app)
      .post(`/api/v1/assessments/post-lesson/from-session/${sessionId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(genRes.status).toBe(201);
    const assessment = genRes.body.assessment;

    const answers = assessment.questions.map(
      (q: { id: string; type: string; conceptName: string }) => {
        const strong = q.conceptName === 'Classes and Objects' || q.conceptName === 'Constructors';
        return {
          questionId: q.id,
          ...(q.type === 'mcq' ? { selectedOptionId: strong ? 'a' : 'b' } : {}),
          ...(q.type !== 'mcq' ? { textAnswer: strong ? q.conceptName : 'wrong' } : {}),
          timeSpentSeconds: 15,
        };
      },
    );

    const submitRes = await request(app)
      .post(`/api/v1/assessments/post-lesson/${assessment.id}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalTimeSeconds: 450, answers });
    expect(submitRes.status).toBe(200);

    // 3. Verify weak Inheritance & Polymorphism (and Abstraction) were automatically added to To-Do list
    const todosRes = await request(app)
      .get('/api/v1/remedial/todos/me')
      .set('Authorization', `Bearer ${token}`);
    expect(todosRes.status).toBe(200);
    const topics = todosRes.body.todos.map((t: { topicName: string }) => t.topicName);
    expect(topics).toContain('Inheritance');
    expect(topics).toContain('Polymorphism');
    expect(topics).not.toContain('Classes and Objects');

    const inheritanceTask = todosRes.body.todos.find(
      (t: { topicName: string }) => t.topicName === 'Inheritance',
    );
    expect(inheritanceTask.status).toBe('pending');

    // 4 & 5. Student starts Inheritance revision & adapts with a response (without repeating explanations)
    const teach1 = await request(app)
      .post(`/api/v1/remedial/todos/${inheritanceTask.id}/teach`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(teach1.status).toBe(200);
    expect(teach1.body.task.status).toBe('in_progress');
    expect(teach1.body.step.realWorldAnalogy).toContain('Vehicle');

    const teach2 = await request(app)
      .post(`/api/v1/remedial/todos/${inheritanceTask.id}/teach`)
      .set('Authorization', `Bearer ${token}`)
      .send({ studentResponse: 'It reuses properties from Vehicle.' });
    expect(teach2.status).toBe(200);
    expect(teach2.body.step.stepNumber).toBe(2);
    expect(seenTeachingPrompts[1]).toContain('Simple step-by-step explanation #1');

    // 6. Student starts & completes remedial reassessment
    const reassessStart = await request(app)
      .post(`/api/v1/remedial/todos/${inheritanceTask.id}/reassess/start`)
      .set('Authorization', `Bearer ${token}`);
    expect(reassessStart.status).toBe(200);
    expect(reassessStart.body.questions.length).toBeGreaterThanOrEqual(2);

    const reassessAnswers = reassessStart.body.questions.map((q: { id: string; type: string }) => ({
      questionId: q.id,
      ...(q.type === 'mcq'
        ? { selectedOptionId: 'a' }
        : {
            textAnswer:
              'Inheritance allows a subclass to reuse fields and methods from a parent class cleanly.',
          }),
    }));

    const reassessSubmit = await request(app)
      .post(`/api/v1/remedial/todos/${inheritanceTask.id}/reassess/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ timeSpentSeconds: 45, answers: reassessAnswers });
    expect(reassessSubmit.status).toBe(200);

    // 7, 8, 9. Comparison, adaptive profile update, and task completion
    expect(reassessSubmit.body.currentScorePercentage).toBe(100);
    expect(reassessSubmit.body.improvementDelta).toBeGreaterThan(0);
    expect(reassessSubmit.body.understandingSufficient).toBe(true);
    expect(reassessSubmit.body.task.status).toBe('completed');
    expect(reassessSubmit.body.profile.conceptsMastered).toContain('Inheritance');

    // Student can update working learning preference
    const prefRes = await request(app)
      .patch('/api/v1/remedial/profile/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ workingLearningPreference: 'code-first examples with quick checks' });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.profile.workingLearningPreference).toBe(
      'code-first examples with quick checks',
    );
  });
});
