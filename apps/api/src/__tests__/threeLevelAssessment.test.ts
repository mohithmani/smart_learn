import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { AIProviderAdapter } from '../adapters/ai.adapter.js';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryLearnerProfileRepository } from '../modules/learner-profiles/learnerProfile.repository.js';

describe('Three-Level Initial Knowledge Assessment (/api/v1/assessments/three-level)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId = 'tla-learner-1') {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  function createMockGemmaAdapter(): AIProviderAdapter {
    return {
      id: 'ollama-gemma',
      model: 'gemma3:4b',
      isConfigured: () => true,
      generate: async (req) => {
        if (req.task === 'grading_rubric') {
          const parsedInput = JSON.parse(req.userPrompt) as { studentAnswer: string };
          const hasReasoning = parsedInput.studentAnswer.length > 35;
          return {
            provider: 'ollama-gemma',
            model: 'gemma3:4b',
            rawText: JSON.stringify({
              score: hasReasoning ? 1 : 0.3,
              feedback: hasReasoning
                ? 'Strong reasoning and accurate explanation.'
                : 'Keywords alone do not demonstrate full understanding.',
              reasoningDemonstrated: hasReasoning,
            }),
          };
        }

        const input = JSON.parse(req.userPrompt) as {
          difficultyLevel: 'easy' | 'medium' | 'difficult';
        };
        const lvl = input.difficultyLevel;
        const questions = Array.from({ length: 10 }, (_, idx) => {
          const num = idx + 1;
          if (num <= 4) {
            return {
              id: `${lvl}-q${num}`,
              level: lvl,
              questionNumber: num,
              type: 'mcq',
              conceptId: 'concept-mern-react',
              conceptName: 'React.js Architecture & State Management',
              prompt: `[${lvl}] React state question ${num}`,
              options: [
                { id: 'a', text: 'Use hooks and immutable state updates' },
                { id: 'b', text: 'Mutate DOM directly inside render' },
                { id: 'c', text: 'Store secrets in localStorage' },
                { id: 'd', text: 'Skip keys in lists' },
              ],
              correctOptionIds: ['a'],
              explanation: 'React relies on immutable state updates.',
            };
          }
          if (num <= 6) {
            return {
              id: `${lvl}-q${num}`,
              level: lvl,
              questionNumber: num,
              type: 'fill_blank',
              conceptId: 'concept-mern-ts',
              conceptName: 'Modern JavaScript & TypeScript',
              prompt: `[${lvl}] Validation library used with TypeScript: ____`,
              expectedAnswer: 'Zod',
              explanation: 'Zod validates runtime payloads.',
            };
          }
          return {
            id: `${lvl}-q${num}`,
            level: lvl,
            questionNumber: num,
            type: 'practical_scenario',
            conceptId: 'concept-mern-auth',
            conceptName: 'REST APIs, Authentication & RBAC',
            prompt: `[${lvl}] Explain how to secure refresh tokens in Express (${num}).`,
            evaluationRubric: 'Must mention HttpOnly cookies, rotation, and CSRF origin checks.',
            explanation: 'Use HttpOnly cookies with rotation and origin checks.',
          };
        });

        return {
          provider: 'ollama-gemma',
          model: 'gemma3:4b',
          rawText: JSON.stringify({ questions }),
        };
      },
    };
  }

  function buildAnswersForQuestions(
    questions: Array<{ id: string; type: string }>,
    strongOpenAnswer = true,
  ) {
    const answers: Record<
      string,
      { questionId: string; selectedOptionIds?: string[]; textAnswer?: string }
    > = {};
    for (const q of questions) {
      if (q.type === 'mcq' || q.type === 'multi_select') {
        answers[q.id] = { questionId: q.id, selectedOptionIds: ['a'] };
      } else if (q.type === 'fill_blank') {
        answers[q.id] = { questionId: q.id, textAnswer: 'Zod' };
      } else {
        answers[q.id] = {
          questionId: q.id,
          textAnswer: strongOpenAnswer
            ? 'Store refresh tokens in HttpOnly cookies because JavaScript cannot read them, and rotate tokens on refresh.'
            : 'JWT cookie',
        };
      }
    }
    return answers;
  }

  it('enforces sequential Easy -> Medium -> Difficult flow, grades with Gemma rubric, saves knowledge profile, and generates personalized roadmap', async () => {
    const app = createApp(env, {
      aiProviderAdapter: createMockGemmaAdapter(),
      learnerProfileRepository: new InMemoryLearnerProfileRepository(),
    });
    const token = signLearner('tla-user-99');

    // 1. Start session
    const startRes = await request(app)
      .post('/api/v1/assessments/three-level/start')
      .set('Authorization', `Bearer ${token}`)
      .send({
        specializationId: 'spec-cs-mern',
        selectedConceptIds: ['concept-mern-react', 'concept-mern-ts'],
        additionalKnowledge: 'Built small React forms with Vite',
        weeklyHours: 10,
      });
    expect(startRes.status).toBe(201);
    const session = startRes.body.session;
    expect(session.status).toBe('easy_in_progress');
    expect(session.levels.easy.questions).toHaveLength(10);
    expect(session.levels.easy.generationSource).toBe('ollama-gemma');
    // Answers/explanations must not be leaked to client
    expect(session.levels.easy.questions[0].correctOptionIds).toBeUndefined();

    // 2. Cannot skip directly to medium
    const skipAttempt = await request(app)
      .post(`/api/v1/assessments/three-level/${session.id}/levels/medium/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: {} });
    expect(skipAttempt.status).toBe(409);

    // 3. Save answers incrementally & complete Easy (with keyword-only open answers to verify no full marks)
    const easyAnswers = buildAnswersForQuestions(session.levels.easy.questions, false);
    const saveRes = await request(app)
      .patch(`/api/v1/assessments/three-level/${session.id}/answers`)
      .set('Authorization', `Bearer ${token}`)
      .send({ level: 'easy', currentQuestionIndex: 4, answers: easyAnswers });
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.session.currentQuestionIndex).toBe(4);

    const completeEasy = await request(app)
      .post(`/api/v1/assessments/three-level/${session.id}/levels/easy/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: easyAnswers });
    expect(completeEasy.status).toBe(200);
    expect(completeEasy.body.session.status).toBe('easy_completed');
    expect(completeEasy.body.session.levels.easy.evaluation.score).toBeLessThan(10);

    // 4. Continue to Medium & complete Medium
    const contMed = await request(app)
      .post(`/api/v1/assessments/three-level/${session.id}/continue`)
      .set('Authorization', `Bearer ${token}`);
    expect(contMed.status).toBe(200);
    expect(contMed.body.session.status).toBe('medium_in_progress');
    expect(contMed.body.session.levels.medium.questions).toHaveLength(10);

    const medAnswers = buildAnswersForQuestions(contMed.body.session.levels.medium.questions, true);
    const completeMed = await request(app)
      .post(`/api/v1/assessments/three-level/${session.id}/levels/medium/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: medAnswers });
    expect(completeMed.status).toBe(200);
    expect(completeMed.body.session.status).toBe('medium_completed');
    expect(completeMed.body.session.levels.medium.evaluation.score).toBe(10);

    // 5. Continue to Difficult & complete Difficult -> triggers final report + personalized roadmap
    const contDiff = await request(app)
      .post(`/api/v1/assessments/three-level/${session.id}/continue`)
      .set('Authorization', `Bearer ${token}`);
    expect(contDiff.status).toBe(200);
    expect(contDiff.body.session.levels.difficult.questions).toHaveLength(10);

    const diffAnswers = buildAnswersForQuestions(
      contDiff.body.session.levels.difficult.questions,
      true,
    );
    const completeDiff = await request(app)
      .post(`/api/v1/assessments/three-level/${session.id}/levels/difficult/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: diffAnswers });
    expect(completeDiff.status).toBe(200);
    expect(completeDiff.body.session.status).toBe('completed');
    expect(completeDiff.body.session.finalReport.maxScore).toBe(30);
    expect(completeDiff.body.session.finalReport.understoodConcepts.length).toBeGreaterThan(0);
    expect(
      completeDiff.body.session.finalReport.insufficientEvidenceConcepts.length,
    ).toBeGreaterThan(0);
    expect(completeDiff.body.session.generatedRoadmapId).toBeDefined();

    // 6. Knowledge profile endpoint returns saved assessment for subsequent AI sessions
    const kpRes = await request(app)
      .get('/api/v1/assessments/three-level/knowledge-profile/me')
      .set('Authorization', `Bearer ${token}`);
    expect(kpRes.status).toBe(200);
    expect(kpRes.body.profile.specializationId).toBe('spec-cs-mern');
    expect(kpRes.body.profile.status).toBe('completed');
  });
});
