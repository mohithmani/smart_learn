import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { AIProviderAdapter } from '../adapters/ai.adapter.js';
import type { YouTubeAdapter } from '../adapters/youtube.adapter.js';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('Intelligent AI Router (/api/v1/tutor/route, /router/metrics, /router/config)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signUser(role: 'learner' | 'admin', userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: [role] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('routes DIRECT_MODE to Gemma only, caches OPTIMIZED_MODE instructions, and falls back when Gemini fails', async () => {
    let geminiCalls = 0;
    let shouldFailGemini = false;
    let gemmaCallCount = 0;

    const mockGemma: AIProviderAdapter = {
      id: 'ollama-gemma',
      model: 'gemma3:4b',
      isConfigured: () => true,
      generate: async (req) => {
        gemmaCallCount += 1;
        // Simulate 1 malformed JSON response on the 2nd call to test validation + regeneration
        if (gemmaCallCount === 2) {
          return { provider: 'ollama-gemma', model: 'gemma3:4b', rawText: 'NOT_JSON{' };
        }
        return {
          provider: 'ollama-gemma',
          model: 'gemma3:4b',
          rawText: JSON.stringify({
            answer: `Gemma handled: ${req.userPrompt.slice(0, 40)}`,
            confidence: 'high',
            limitations: 'Verified locally.',
            nextAction: 'Try a practice exercise.',
            citations: [],
          }),
        };
      },
    };

    const mockGemini: AIProviderAdapter = {
      id: 'gemini',
      model: 'gemini-2.0-flash',
      isConfigured: () => true,
      generate: async () => {
        geminiCalls += 1;
        if (shouldFailGemini) {
          throw new Error('Gemini rate limit');
        }
        return {
          provider: 'gemini',
          model: 'gemini-2.0-flash',
          rawText: 'Teach in 3 progressive steps with a counterexample.',
        };
      },
    };

    const app = createApp(env, {
      aiProviderAdapter: mockGemma,
      geminiAdapter: mockGemini,
    });
    const learner1 = signUser('learner', 'router-learner-1');
    const learner2 = signUser('learner', 'router-learner-2');
    const admin = signUser('admin', 'router-admin-1');

    // 1. DIRECT_MODE: java_code_example never calls Gemini
    const directRes = await request(app)
      .post('/api/v1/tutor/route')
      .set('Authorization', `Bearer ${learner1}`)
      .send({
        topic: 'Java Streams',
        taskType: 'java_code_example',
        difficulty: 'beginner',
        question: 'Show a Java stream filter example.',
        consentToAiProcessing: true,
        allowExternalCloud: true,
      });
    expect(directRes.status).toBe(200);
    expect(directRes.body.mode).toBe('DIRECT_MODE');
    expect(directRes.body.usedGemini).toBe(false);
    expect(geminiCalls).toBe(0);

    // 2. OPTIMIZED_MODE (1st call): triggers validation retry on Gemma + calls Gemini once and caches
    const opt1 = await request(app)
      .post('/api/v1/tutor/route')
      .set('Authorization', `Bearer ${learner1}`)
      .send({
        topic: 'Distributed Consensus',
        taskType: 'complex_lesson',
        difficulty: 'advanced',
        question: 'Explain Raft leader election.',
        consentToAiProcessing: true,
        allowExternalCloud: true,
      });
    expect(opt1.status).toBe(200);
    expect(opt1.body.mode).toBe('OPTIMIZED_MODE');
    expect(opt1.body.usedGemini).toBe(true);
    expect(opt1.body.cacheHit).toBe(false);
    expect(opt1.body.validationAttempts).toBe(2);
    expect(geminiCalls).toBe(1);

    // 3. OPTIMIZED_MODE (2nd call for same topic/task/difficulty by different student): cache hit, 0 extra Gemini calls
    const opt2 = await request(app)
      .post('/api/v1/tutor/route')
      .set('Authorization', `Bearer ${learner2}`)
      .send({
        topic: 'Distributed Consensus',
        taskType: 'complex_lesson',
        difficulty: 'advanced',
        question: 'How does Raft handle split votes?',
        consentToAiProcessing: true,
        allowExternalCloud: true,
      });
    expect(opt2.status).toBe(200);
    expect(opt2.body.cacheHit).toBe(true);
    expect(opt2.body.usedGemini).toBe(false);
    expect(geminiCalls).toBe(1);

    // 4. Gemini Failure Fallback in OPTIMIZED_MODE: uses predefined template + Gemma
    shouldFailGemini = true;
    const fallbackRes = await request(app)
      .post('/api/v1/tutor/route')
      .set('Authorization', `Bearer ${learner1}`)
      .send({
        topic: 'Dynamic Programming',
        taskType: 'difficult_concept',
        difficulty: 'intermediate',
        question: 'Explain memoization vs tabulation.',
        consentToAiProcessing: true,
        allowExternalCloud: true,
      });
    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.body.mode).toBe('OPTIMIZED_MODE');
    expect(fallbackRes.body.usedFallbackTemplate).toBe(true);
    expect(fallbackRes.body.provider).toBe('ollama-gemma');

    // 5. Developer-only metrics & configurable routing rules
    const forbiddenMetrics = await request(app)
      .get('/api/v1/tutor/router/metrics')
      .set('Authorization', `Bearer ${learner1}`);
    expect(forbiddenMetrics.status).toBe(403);

    const metricsRes = await request(app)
      .get('/api/v1/tutor/router/metrics')
      .set('Authorization', `Bearer ${admin}`);
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.metrics.totalRequests).toBe(4);
    expect(metricsRes.body.metrics.cacheHits).toBe(1);
    expect(metricsRes.body.metrics.validationFailures).toBe(1);

    const configRes = await request(app)
      .put('/api/v1/tutor/router/config')
      .set('Authorization', `Bearer ${admin}`)
      .send({ taskRoutes: { practice_questions: 'OPTIMIZED_MODE' } });
    expect(configRes.status).toBe(200);
    expect(configRes.body.config.taskRoutes.practice_questions).toBe('OPTIMIZED_MODE');
  });

  it('handles RESEARCH_MODE with YouTube + RAG search and returns 503 when Ollama is offline', async () => {
    const mockYouTube: YouTubeAdapter = {
      isConfigured: () => true,
      searchVideos: async () => [
        {
          videoId: 'yt-123',
          title: 'React 19 Overview',
          channelTitle: 'Tech Docs',
          description: 'Latest features',
          durationLabel: '12:30',
          attribution: 'YouTube Data API v3',
          relevanceRationale: 'Matches React 19 query',
          courseId: 'course-ts-fullstack',
          transcriptProvenance: 'none',
        },
      ],
    };
    const mockGemini: AIProviderAdapter = {
      id: 'gemini',
      model: 'gemini-2.0-flash',
      isConfigured: () => true,
      generate: async () => ({
        provider: 'gemini',
        model: 'gemini-2.0-flash',
        rawText: JSON.stringify({
          answer: 'Latest React 19 and Zod documentation summary.',
          confidence: 'high',
          limitations: 'Based on retrieved search sources.',
          nextAction: 'Review official docs.',
          citations: [],
        }),
      }),
    };
    const offlineGemma: AIProviderAdapter = {
      id: 'ollama-gemma',
      model: 'gemma3:4b',
      isConfigured: () => true,
      generate: async () => {
        throw new Error('Ollama connection refused');
      },
    };

    const app = createApp(env, {
      aiProviderAdapter: offlineGemma,
      geminiAdapter: mockGemini,
      youtubeAdapter: mockYouTube,
    });
    const learner = signUser('learner', 'research-learner-1');

    const resMode = await request(app)
      .post('/api/v1/tutor/route')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        topic: 'React 19',
        taskType: 'youtube_resources',
        difficulty: 'intermediate',
        question: 'Find latest React 19 learning videos and Zod docs.',
        consentToAiProcessing: true,
        allowExternalCloud: true,
      });
    expect(resMode.status).toBe(200);
    expect(resMode.body.mode).toBe('RESEARCH_MODE');
    expect(resMode.body.provider).toBe('search+gemini');
    expect(resMode.body.output.citations.length).toBeGreaterThan(0);

    // Ollama offline in DIRECT_MODE returns 503 instead of fabricated content
    const offlineDirect = await request(app)
      .post('/api/v1/tutor/route')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        topic: 'Java',
        taskType: 'basic_explanation',
        difficulty: 'beginner',
        question: 'What is a class?',
        consentToAiProcessing: true,
        allowExternalCloud: false,
      });
    expect(offlineDirect.status).toBe(503);
    expect(offlineDirect.body.error).toContain('Ollama');
  });
});
