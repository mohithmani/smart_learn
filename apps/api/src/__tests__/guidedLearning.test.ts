import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryLearnerProfileRepository } from '../modules/learner-profiles/learnerProfile.repository.js';

describe('Guided Learning Foundation & Learner Memory API (/api/v1/guided-learning)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('persists learner memory, orchestrates next pending concept, resumes exact teaching section, and enforces ownership', async () => {
    const app = createApp(env, {
      learnerProfileRepository: new InMemoryLearnerProfileRepository(),
    });
    const tokenA = signLearner('guided-student-a');
    const tokenB = signLearner('guided-student-b');

    // 1. Start Guided Learning for cs-mern-fullstack -> retrieves progress + memory + picks next pending concept
    const startRes = await request(app)
      .post('/api/v1/guided-learning/start')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ courseId: 'cs-mern-fullstack' });

    expect(startRes.status).toBe(200);
    expect(startRes.body.session.courseId).toBe('cs-mern-fullstack');
    expect(startRes.body.session.currentTeachingSection).toBe('concept_overview');
    expect(startRes.body.session.status).toBe('In Progress');
    expect(startRes.body.nextConcept.topicId).toBeTruthy();
    expect(startRes.body.learnerMemory.studentId).toBeTruthy();

    const sessionId = startRes.body.session.id as string;

    // 2. Complete first teaching section -> persists completedSections & advances currentTeachingSection
    const patchSectionRes = await request(app)
      .patch(`/api/v1/guided-learning/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        completedSection: 'concept_overview',
        elapsedSecondsDelta: 120,
      });

    expect(patchSectionRes.status).toBe(200);
    expect(patchSectionRes.body.session.completedSections).toEqual(['concept_overview']);
    expect(patchSectionRes.body.session.currentTeachingSection).toBe('visual_examples');
    expect(patchSectionRes.body.session.elapsedSeconds).toBe(120);

    // 3. Resume active session -> returns exact stopped section
    const activeRes = await request(app)
      .get('/api/v1/guided-learning/sessions/active?courseId=cs-mern-fullstack')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(activeRes.status).toBe(200);
    expect(activeRes.body.session.id).toBe(sessionId);
    expect(activeRes.body.session.currentTeachingSection).toBe('visual_examples');
    expect(activeRes.body.session.completedSections).toEqual(['concept_overview']);

    // 4. Flag Revision Required -> updates course_progress & creates revision_schedules entry
    const revisionRes = await request(app)
      .patch(`/api/v1/guided-learning/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        status: 'Revision Required',
        revisionReason: 'Needs extra practice on flexbox layout',
      });

    expect(revisionRes.status).toBe(200);
    expect(revisionRes.body.session.status).toBe('Revision Required');

    const progressRes = await request(app)
      .get('/api/v1/guided-learning/courses/cs-mern-fullstack/progress')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(progressRes.status).toBe(200);
    const updatedTopic = progressRes.body.courseProgress.topics.find(
      (t: { topicId: string }) => t.topicId === startRes.body.session.topicId,
    );
    expect(updatedTopic.status).toBe('Revision Required');

    const memoryRes = await request(app)
      .get('/api/v1/guided-learning/memory')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(memoryRes.status).toBe(200);
    expect(memoryRes.body.memory.revisionSchedules.length).toBeGreaterThan(0);
    expect(memoryRes.body.memory.recentSessions.length).toBeGreaterThan(0);

    // 5. Ownership check -> Student B cannot modify Student A's session
    const forbiddenRes = await request(app)
      .patch(`/api/v1/guided-learning/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ completedSection: 'visual_examples' });

    expect(forbiddenRes.status).toBe(403);
  });

  it('validates Part 2 & Part 3 with Java Inheritance and Polymorphism: section completion -> Assessment Pending -> low score adaptive revision -> fresh questions -> mastery progression & coding practice', async () => {
    const app = createApp(env, {
      learnerProfileRepository: new InMemoryLearnerProfileRepository(),
    });
    const token = signLearner('java-oop-student');

    // 1. Start Guided Learning on a Java Inheritance and Polymorphism course
    const startRes = await request(app)
      .post('/api/v1/guided-learning/start')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: 'Java Inheritance and Polymorphism' });
    expect(startRes.status).toBe(200);
    const sessionId = startRes.body.session.id as string;

    // 2. Complete all 4 teaching sections sequentially -> triggers Assessment Pending
    for (const sec of ['concept_overview', 'visual_examples', 'practice_check', 'summary']) {
      const stepRes = await request(app)
        .patch(`/api/v1/guided-learning/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ completedSection: sec, elapsedSecondsDelta: 60 });
      expect(stepRes.status).toBe(200);
    }

    const activeAfterTeach = await request(app)
      .get(
        '/api/v1/guided-learning/sessions/active?courseId=Java%20Inheritance%20and%20Polymorphism',
      )
      .set('Authorization', `Bearer ${token}`);
    expect(activeAfterTeach.body.session.status).toBe('Assessment Pending');

    // 3. Generate Assessment Attempt #1 -> intentionally submit wrong answers (low score -> Revision Required)
    const gen1 = await request(app)
      .post(`/api/v1/guided-learning/sessions/${sessionId}/assessment`)
      .set('Authorization', `Bearer ${token}`)
      .send({ masteryThresholdPercent: 70 });
    expect(gen1.status).toBe(201);
    const a1 = gen1.body.assessment;
    expect(a1.attemptNumber).toBe(1);
    expect(a1.questions).toHaveLength(3);

    const failSubmit = await request(app)
      .post(`/api/v1/guided-learning/assessments/${a1.id}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        answers: a1.questions.map((q: { id: string; type: string }) => ({
          questionId: q.id,
          ...(q.type === 'mcq' ? { selectedOptionId: 'c' } : { textAnswer: 'idk' }),
        })),
      });
    expect(failSubmit.status).toBe(200);
    expect(failSubmit.body.assessment.passed).toBe(false);
    expect(failSubmit.body.assessment.scorePercent).toBe(0);
    expect(failSubmit.body.assessment.weakConcepts.length).toBeGreaterThan(0);
    expect(failSubmit.body.session.status).toBe('Revision Required');
    expect(failSubmit.body.assessment.whiteboardDiagramPrompt).toBeTruthy();

    // 4. Generate Fresh Assessment Attempt #2 -> verify fresh questions and pass with mastery
    const gen2 = await request(app)
      .post(`/api/v1/guided-learning/sessions/${sessionId}/assessment`)
      .set('Authorization', `Bearer ${token}`)
      .send({ masteryThresholdPercent: 70 });
    expect(gen2.status).toBe(201);
    const a2 = gen2.body.assessment;
    expect(a2.attemptNumber).toBe(2);
    expect(a2.questions[0].prompt).not.toBe(a1.questions[0].prompt);

    const passSubmit = await request(app)
      .post(`/api/v1/guided-learning/assessments/${a2.id}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        answers: a2.questions.map((q: { id: string; type: string }) => ({
          questionId: q.id,
          ...(q.type === 'mcq'
            ? { selectedOptionId: 'a' }
            : {
                textAnswer:
                  'Runtime polymorphism dispatches overridden methods on each subclass via @Override.',
              }),
        })),
      });
    expect(passSubmit.status).toBe(200);
    expect(passSubmit.body.assessment.passed).toBe(true);
    expect(passSubmit.body.assessment.scorePercent).toBe(100);
    expect(passSubmit.body.session.status).toBe('Mastered');

    // Verify both attempts are preserved (never overwritten)
    const historyRes = await request(app)
      .get(`/api/v1/guided-learning/sessions/${sessionId}/assessments`)
      .set('Authorization', `Bearer ${token}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.assessments).toHaveLength(2);

    // 5. Coding Practice (Easy, Medium, Difficult) + evaluation + Learner Memory persistence
    const problemsRes = await request(app)
      .get(`/api/v1/guided-learning/sessions/${sessionId}/coding-problems`)
      .set('Authorization', `Bearer ${token}`);
    expect(problemsRes.status).toBe(200);
    expect(problemsRes.body.problems).toHaveLength(3);

    const easyProblem = problemsRes.body.problems[0];
    const runRes = await request(app)
      .post(`/api/v1/guided-learning/sessions/${sessionId}/coding-run`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        problemId: easyProblem.id,
        code: easyProblem.starterCode,
        language: easyProblem.language,
      });
    expect(runRes.status).toBe(200);
    expect(runRes.body.evaluation.passed).toBe(true);
    expect(runRes.body.codingPerformance.totalSolved).toBe(1);

    const finalMemory = await request(app)
      .get('/api/v1/guided-learning/memory')
      .set('Authorization', `Bearer ${token}`);
    expect(finalMemory.status).toBe(200);
    expect(finalMemory.body.memory.recentAssessments.length).toBeGreaterThanOrEqual(2);
    expect(finalMemory.body.memory.codingPerformance.totalSolved).toBe(1);
    expect(finalMemory.body.memory.conceptMastery.length).toBeGreaterThan(0);
  });
});
