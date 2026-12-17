import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { AIProviderAdapter } from '../adapters/ai.adapter.js';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('Automatic Post-Lesson Assessment System — Java OOP (/api/v1/assessments/post-lesson)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId = 'java-oop-learner-1') {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('triggers 30-question assessment on Java OOP lesson completion, evaluates answers & time, classifies weak concepts, and populates dashboard', async () => {
    const mockGemma: AIProviderAdapter = {
      id: 'ollama-gemma',
      model: 'gemma3:4b',
      isConfigured: () => true,
      generate: async (req) => {
        if (req.task === 'grading_rubric') {
          const parsed = JSON.parse(req.userPrompt) as { concept: string; studentAnswer: string };
          const strong =
            parsed.concept === 'Classes and Objects' || parsed.concept === 'Constructors';
          const medium = parsed.concept === 'Inheritance';
          return {
            provider: 'ollama-gemma',
            model: 'gemma3:4b',
            rawText: JSON.stringify({
              score: strong ? 1 : medium ? 0.6 : 0.1,
              explanation: strong
                ? 'Accurate Java OOP application.'
                : `Misconception detected on ${parsed.concept}.`,
              misconception: strong ? undefined : `Needs practice on ${parsed.concept}`,
            }),
          };
        }
        // Return empty so service exercises lesson-grounded synthesis across all 5 Java OOP concepts
        return {
          provider: 'ollama-gemma',
          model: 'gemma3:4b',
          rawText: JSON.stringify({ questions: [] }),
        };
      },
    };

    const app = createApp(env, { aiProviderAdapter: mockGemma });
    const token = signLearner('java-student-1');

    // 1. Start Java OOP lesson session
    const lessonRes = await request(app)
      .post('/api/v1/lessons/les-java-oop/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: 'course-ts-fullstack' });
    expect(lessonRes.status).toBe(200);
    const session = lessonRes.body.session;
    expect(session.title).toContain('Java Object-Oriented Programming');
    expect(session.concepts).toEqual([
      'Classes and Objects',
      'Constructors',
      'Inheritance',
      'Polymorphism',
      'Abstraction',
    ]);

    // Cannot generate assessment before completing lesson
    const blockedRes = await request(app)
      .post(`/api/v1/assessments/post-lesson/from-session/${session.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(blockedRes.status).toBe(409);

    // 2. Complete the Java OOP lesson
    const completeRes = await request(app)
      .post(`/api/v1/lessons/sessions/${session.id}/complete`)
      .set('Authorization', `Bearer ${token}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.session.status).toBe('completed');

    // 3. Trigger automatic 30-question assessment generation
    const genRes = await request(app)
      .post(`/api/v1/assessments/post-lesson/from-session/${session.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(genRes.status).toBe(201);
    const assessment = genRes.body.assessment;
    expect(assessment.questions).toHaveLength(30);
    expect(
      assessment.questions.filter((q: { difficulty: string }) => q.difficulty === 'easy'),
    ).toHaveLength(10);
    expect(
      assessment.questions.filter((q: { difficulty: string }) => q.difficulty === 'medium'),
    ).toHaveLength(10);
    expect(
      assessment.questions.filter((q: { difficulty: string }) => q.difficulty === 'hard'),
    ).toHaveLength(10);

    // Ensure no duplicate prompts
    const prompts = new Set(assessment.questions.map((q: { prompt: string }) => q.prompt));
    expect(prompts.size).toBe(30);

    // 4. Submit answers simulating strong Classes/Constructors, medium Inheritance, weak Polymorphism/Abstraction
    const answers = assessment.questions.map(
      (q: { id: string; type: string; conceptName: string }) => {
        const isStrong =
          q.conceptName === 'Classes and Objects' || q.conceptName === 'Constructors';
        const isMedium = q.conceptName === 'Inheritance';
        if (q.type === 'mcq') {
          return {
            questionId: q.id,
            selectedOptionId: isStrong || isMedium ? 'a' : 'b',
            timeSpentSeconds: isStrong ? 12 : 25,
          };
        }
        if (q.type === 'fill_blank') {
          return {
            questionId: q.id,
            textAnswer: isStrong ? q.conceptName : 'wrong term',
            timeSpentSeconds: 10,
          };
        }
        return {
          questionId: q.id,
          textAnswer: isStrong
            ? `In Java OOP, ${q.conceptName} encapsulates behavior because it structures reusable components.`
            : isMedium
              ? `In Java OOP, ${q.conceptName} reuses parent methods.`
              : 'unclear',
          timeSpentSeconds: isStrong ? 18 : 35,
        };
      },
    );

    const submitRes = await request(app)
      .post(`/api/v1/assessments/post-lesson/${assessment.id}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalTimeSeconds: 520, answers });
    expect(submitRes.status).toBe(200);

    const evaluated = submitRes.body.assessment;
    expect(evaluated.status).toBe('submitted');
    expect(evaluated.scores.maxScore).toBe(30);
    expect(evaluated.timeAnalysis).toContain('520s');

    const byConcept = new Map<string, { result: string; scorePercentage: number }>(
      evaluated.conceptPerformance.map(
        (c: { concept: string; result: string; scorePercentage: number }) => [c.concept, c],
      ),
    );
    expect(byConcept.get('Classes and Objects')?.result).toBe('Mastered');
    expect(byConcept.get('Constructors')?.result).toBe('Mastered');
    expect(['Poor Understanding', 'Not Yet Understood']).toContain(
      byConcept.get('Polymorphism')?.result,
    );
    expect(['Poor Understanding', 'Not Yet Understood']).toContain(
      byConcept.get('Abstraction')?.result,
    );

    // Duplicate submission prevented
    const dupSubmit = await request(app)
      .post(`/api/v1/assessments/post-lesson/${assessment.id}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalTimeSeconds: 10, answers });
    expect(dupSubmit.status).toBe(409);

    // 5. Dashboard reflects accurate results & history
    const dashRes = await request(app)
      .get('/api/v1/assessments/post-lesson/history/me')
      .set('Authorization', `Bearer ${token}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.dashboard.totalAssessments).toBe(1);
    expect(dashRes.body.dashboard.totalTimeSeconds).toBe(520);
    expect(dashRes.body.dashboard.strengths.length).toBeGreaterThan(0);
    expect(dashRes.body.dashboard.weakAreas.length).toBeGreaterThan(0);
    expect(dashRes.body.dashboard.history).toHaveLength(1);
  });
});
