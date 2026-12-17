import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { CodingChallenge, CodingPlatformInfo } from '@focusly/shared';
import { createApp } from '../app.js';
import type {
  AIGenerateRawResponse,
  AIGenerateRequest,
  AIProviderAdapter,
} from '../adapters/ai.adapter.js';
import { loadApiEnv } from '../config/env.js';
import type { LearnerProfileRepository } from '../modules/learner-profiles/learnerProfile.repository.js';
import { InMemoryMasteryRepository } from '../modules/mastery/mastery.repository.js';
import { InMemoryRemedialRepository } from '../modules/remedial/remedial.repository.js';

function createInMemoryProfileRepo(): LearnerProfileRepository {
  const store = new Map<string, Awaited<ReturnType<LearnerProfileRepository['upsertByUserId']>>>();
  return {
    async findByUserId(userId) {
      return store.get(userId) ?? null;
    },
    async upsertByUserId(userId, input) {
      const profile = {
        userId,
        ...input,
        streamId: input.standaloneMode ? null : (input.streamId ?? null),
        specializationId: input.standaloneMode ? null : (input.specializationId ?? null),
        careerPathId: input.standaloneMode ? null : (input.careerPathId ?? null),
        updatedAt: new Date().toISOString(),
      };
      store.set(userId, profile);
      return profile;
    },
  };
}

function createMockOllamaAdapter(): AIProviderAdapter {
  return {
    id: 'ollama-gemma',
    model: 'gemma3:4b',
    isConfigured: () => true,
    generate: async (input: AIGenerateRequest): Promise<AIGenerateRawResponse> => {
      const specMatch = input.userPrompt.match(/Specialization:\s*([^\n]+)/i);
      const levelMatch = input.userPrompt.match(/Skill Level:\s*([^\n]+)/i);
      const spec = specMatch?.[1]?.trim() ?? 'MERN Stack Development';
      const level = levelMatch?.[1]?.trim() ?? 'beginner';
      return {
        provider: 'ollama-gemma',
        model: 'gemma3:4b',
        rawText: JSON.stringify({
          searchRequirement: `Find ${level}-level coding challenges for ${spec} aligned with the student's Focusly mastery profile.`,
          recommendedFocus: `${spec} (${level})`,
        }),
      };
    },
  };
}

function createMockGeminiAdapter(): AIProviderAdapter {
  return {
    id: 'gemini',
    model: 'gemini-2.5-flash',
    isConfigured: () => true,
    generate: async (): Promise<AIGenerateRawResponse> => ({
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      rawText: JSON.stringify({
        challenges: [
          {
            title: 'React State & Derived Props Counter Kata',
            platform: 'HackerRank',
            programmingLanguage: 'JavaScript',
            relatedConcept: 'React Components & State Management',
            difficulty: 'beginner',
            skillsRequired: ['JavaScript', 'React', 'Functions'],
            shortExplanation:
              'Practice pure state updates and event-driven counter logic in JavaScript.',
            challengeUrl: 'https://www.hackerrank.com/domains/tutorials/10-days-of-javascript',
            recommendationReason:
              'Reinforces JavaScript functions and state logic before building full React apps.',
          },
        ],
      }),
    }),
  };
}

describe('Personalised Coding Practice & Challenge Recommendations (/api/v1/coding-practice)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('recommends beginner JS/React challenges for a beginner MERN student and hides advanced contests', async () => {
    const app = createApp(env, {
      learnerProfileRepository: createInMemoryProfileRepo(),
      masteryRepository: new InMemoryMasteryRepository(),
      remedialRepository: new InMemoryRemedialRepository(),
      aiProviderAdapter: createMockOllamaAdapter(),
      geminiAdapter: createMockGeminiAdapter(),
    });
    const token = signLearner('learner-cp-mern-beg');

    const res = await request(app)
      .post('/api/v1/coding-practice/recommend')
      .set('Authorization', `Bearer ${token}`)
      .send({
        specializationId: 'spec-cs-mern',
        allowExternalCloud: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.inferredDifficulty).toBe('beginner');
    const challenges = res.body.challenges as CodingChallenge[];
    const platforms = res.body.platforms as CodingPlatformInfo[];

    expect(challenges.length).toBeGreaterThanOrEqual(2);
    expect(challenges.every((c) => c.difficulty === 'beginner')).toBe(true);
    expect(challenges.some((c) => c.programmingLanguage.includes('JavaScript'))).toBe(true);
    expect(platforms.map((p) => p.name)).toEqual(
      expect.arrayContaining([
        'LeetCode',
        'Codeforces',
        'CodeChef',
        'HackerRank',
        'AtCoder',
        'GeeksforGeeks',
      ]),
    );
  });

  it('recommends specialization-specific challenges for AI/ML, Cloud/DevOps, Cybersecurity, and Advanced learners', async () => {
    const masteryRepo = new InMemoryMasteryRepository();
    const app = createApp(env, {
      learnerProfileRepository: createInMemoryProfileRepo(),
      masteryRepository: masteryRepo,
      remedialRepository: new InMemoryRemedialRepository(),
      aiProviderAdapter: createMockOllamaAdapter(),
      geminiAdapter: createMockGeminiAdapter(),
    });

    // Intermediate AI/ML student
    const aimlToken = signLearner('learner-cp-aiml-int');
    await masteryRepo.upsert({
      learnerId: 'learner-cp-aiml-int',
      conceptId: 'python-basics',
      conceptName: 'Python',
      masteryScore: 60,
      confidence: 0.8,
      trend: 'improving',
      lastAssessedAt: new Date().toISOString(),
      evidence: [],
      recommendationReason: 'Good progress',
      reassessmentRequested: false,
      history: [],
    });

    const aimlRes = await request(app)
      .post('/api/v1/coding-practice/recommend')
      .set('Authorization', `Bearer ${aimlToken}`)
      .send({ specializationId: 'spec-cs-aiml' });
    expect(aimlRes.status).toBe(200);
    expect(aimlRes.body.inferredDifficulty).toBe('intermediate');
    const aimlChallenges = aimlRes.body.challenges as CodingChallenge[];
    expect(aimlChallenges.some((c) => c.programmingLanguage.includes('Python'))).toBe(true);
    expect(
      aimlChallenges.some(
        (c) => c.relatedConcept.includes('NumPy') || c.difficulty === 'intermediate',
      ),
    ).toBe(true);

    // Cloud & DevOps student
    const cloudToken = signLearner('learner-cp-cloud');
    const cloudRes = await request(app)
      .post('/api/v1/coding-practice/recommend')
      .set('Authorization', `Bearer ${cloudToken}`)
      .send({ specializationId: 'spec-cs-cloud-devops', difficulty: 'intermediate' });
    expect(cloudRes.status).toBe(200);
    const cloudChallenges = cloudRes.body.challenges as CodingChallenge[];
    expect(
      cloudChallenges.some(
        (c) =>
          c.skillsRequired.includes('Docker') ||
          c.skillsRequired.includes('Linux') ||
          c.relatedConcept.includes('Docker'),
      ),
    ).toBe(true);

    // Cybersecurity student (authorised environments only)
    const secToken = signLearner('learner-cp-sec');
    const secRes = await request(app)
      .post('/api/v1/coding-practice/recommend')
      .set('Authorization', `Bearer ${secToken}`)
      .send({ specializationId: 'spec-cs-cybersecurity', difficulty: 'intermediate' });
    expect(secRes.status).toBe(200);
    const secChallenges = secRes.body.challenges as CodingChallenge[];
    expect(
      secChallenges.some(
        (c) =>
          c.platform === 'TryHackMe' ||
          c.relatedConcept.includes('Web Security') ||
          c.relatedConcept.includes('OWASP'),
      ),
    ).toBe(true);

    // Advanced student receives advanced challenges
    const advToken = signLearner('learner-cp-adv');
    await masteryRepo.upsert({
      learnerId: 'learner-cp-adv',
      conceptId: 'dsa-core',
      conceptName: 'Graphs & DP',
      masteryScore: 88,
      confidence: 0.9,
      trend: 'improving',
      lastAssessedAt: new Date().toISOString(),
      evidence: [],
      recommendationReason: 'Strong mastery',
      reassessmentRequested: false,
      history: [],
    });

    const advRes = await request(app)
      .post('/api/v1/coding-practice/recommend')
      .set('Authorization', `Bearer ${advToken}`)
      .send({ specializationId: 'spec-cs-mern' });
    expect(advRes.status).toBe(200);
    expect(advRes.body.inferredDifficulty).toBe('advanced');
    const advChallenges = advRes.body.challenges as CodingChallenge[];
    expect(advChallenges.some((c) => c.difficulty === 'advanced')).toBe(true);
  });

  it('persists saved/completed challenges, manual scores, To-Do additions, and updates recommendations when profile changes', async () => {
    const profileRepo = createInMemoryProfileRepo();
    const masteryRepo = new InMemoryMasteryRepository();
    const remedialRepo = new InMemoryRemedialRepository();

    const app = createApp(env, {
      learnerProfileRepository: profileRepo,
      masteryRepository: masteryRepo,
      remedialRepository: remedialRepo,
      aiProviderAdapter: createMockOllamaAdapter(),
      geminiAdapter: createMockGeminiAdapter(),
    });
    const learnerId = 'learner-cp-dynamic';
    const token = signLearner(learnerId);

    // 1. Initially beginner
    const initialRes = await request(app)
      .post('/api/v1/coding-practice/recommend')
      .set('Authorization', `Bearer ${token}`)
      .send({ specializationId: 'spec-cs-mern' });
    expect(initialRes.status).toBe(200);
    expect(initialRes.body.inferredDifficulty).toBe('beginner');
    const firstChallenge = (initialRes.body.challenges as CodingChallenge[])[0];
    if (!firstChallenge) {
      throw new Error('Expected at least one beginner MERN challenge');
    }

    // 2. Save, complete, and record manual performance
    const saveRes = await request(app)
      .post('/api/v1/coding-practice/interact')
      .set('Authorization', `Bearer ${token}`)
      .send({ challengeId: firstChallenge.id, action: 'save' });
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.state.savedChallengeIds).toContain(firstChallenge.id);

    const completeRes = await request(app)
      .post('/api/v1/coding-practice/interact')
      .set('Authorization', `Bearer ${token}`)
      .send({
        challengeId: firstChallenge.id,
        action: 'complete',
        selfScore: '9/10',
        timeSpentMinutes: 20,
        notes: 'Solved all array edge cases.',
      });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.state.completedChallengeIds).toContain(firstChallenge.id);
    expect(completeRes.body.state.practiceHistory[0].selfScore).toBe('9/10');

    // 3. Add difficult concept to Learning To-Do list
    const todoRes = await request(app)
      .post('/api/v1/coding-practice/todo')
      .set('Authorization', `Bearer ${token}`)
      .send({
        topicName: 'Dynamic Programming',
        challengeTitle: firstChallenge.title,
        specializationId: 'spec-cs-mern',
      });
    expect(todoRes.status).toBe(201);
    expect(todoRes.body.task.topicName).toBe('Dynamic Programming');

    const todosInRepo = await remedialRepo.listTodosByStudent(learnerId);
    expect(todosInRepo.some((t) => t.topicName === 'Dynamic Programming')).toBe(true);

    // 4. Student mastery increases -> recommendations update to intermediate/advanced
    await masteryRepo.upsert({
      learnerId,
      conceptId: 'js-core',
      conceptName: 'JavaScript',
      masteryScore: 85,
      confidence: 0.9,
      trend: 'improving',
      lastAssessedAt: new Date().toISOString(),
      evidence: [],
      recommendationReason: 'Mastered JS',
      reassessmentRequested: false,
      history: [],
    });

    const updatedRes = await request(app)
      .post('/api/v1/coding-practice/recommend')
      .set('Authorization', `Bearer ${token}`)
      .send({ specializationId: 'spec-cs-mern' });
    expect(updatedRes.status).toBe(200);
    expect(updatedRes.body.inferredDifficulty).toBe('advanced');
    expect(
      (updatedRes.body.challenges as CodingChallenge[]).some((c) => c.difficulty === 'advanced'),
    ).toBe(true);
  });
});
