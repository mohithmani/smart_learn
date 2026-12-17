import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { AIProviderAdapter } from '../adapters/ai.adapter.js';
import type { YouTubeAdapter } from '../adapters/youtube.adapter.js';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('Task 3: Three.js Declarative Visualizations & Gemini+YouTube Video Support (Java OOP)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId = 'visual-java-1') {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('returns Java Inheritance 3D scene, synchronised stages, and top 2 Gemini+YouTube ranked videos without fake metrics', async () => {
    let seenYouTubeQuery = '';

    const mockGemma: AIProviderAdapter = {
      id: 'ollama-gemma',
      model: 'gemma3:4b',
      isConfigured: () => true,
      generate: async (req) => {
        if (req.task === 'grading_rubric') {
          return {
            provider: 'ollama-gemma',
            model: 'gemma3:4b',
            rawText: JSON.stringify({
              score: 0.2,
              explanation: 'Needs revision on Inheritance.',
              misconception: 'Confused extends keyword.',
            }),
          };
        }
        if (req.task === 'resource_discovery') {
          return {
            provider: 'ollama-gemma',
            model: 'gemma3:4b',
            rawText: JSON.stringify({
              baseQuery: 'Java inheritance extends beginner tutorial',
            }),
          };
        }
        if (req.task === 'explanation') {
          return {
            provider: 'ollama-gemma',
            model: 'gemma3:4b',
            rawText: JSON.stringify({
              explanation: 'A Child class inherits fields and methods from a Parent class.',
              realWorldAnalogy: 'A Car inherits wheels and engine from Vehicle.',
              practicalExample: 'class Car extends Vehicle {}',
              checkQuestion: 'Which keyword connects Car to Vehicle?',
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

    const mockGemini: AIProviderAdapter = {
      id: 'gemini',
      model: 'gemini-2.0-flash',
      isConfigured: () => true,
      generate: async () => ({
        provider: 'gemini',
        model: 'gemini-2.0-flash',
        rawText: JSON.stringify({
          optimizedQuery: 'Java Inheritance explained with Car Vehicle analogy beginner',
        }),
      }),
    };

    const mockYouTube: YouTubeAdapter = {
      isConfigured: () => true,
      searchVideos: async (query) => {
        seenYouTubeQuery = query;
        return [
          {
            videoId: 'vid-inh-1',
            title: 'Java Inheritance Beginner Tutorial with Real Examples',
            channelTitle: 'Code Academy',
            durationLabel: '10:15',
            attribution: 'YouTube Data API v3',
            relevanceRationale: 'Simple step by step inheritance tutorial for beginners',
            courseId: 'course-ts-fullstack',
            transcriptProvenance: 'none',
          },
          {
            videoId: 'vid-inh-2',
            title: 'Java Inheritance Visual Analogy',
            channelTitle: 'Java Mastery',
            durationLabel: '08:40',
            attribution: 'YouTube Data API v3',
            relevanceRationale: 'Visual explanation of parent and child classes',
            courseId: 'course-ts-fullstack',
            transcriptProvenance: 'none',
          },
          {
            videoId: 'vid-inh-3',
            title: 'Unrelated Cooking Vlog',
            channelTitle: 'Chef Channel',
            durationLabel: '15:00',
            attribution: 'YouTube Data API v3',
            relevanceRationale: 'Pasta recipe',
            courseId: 'course-ts-fullstack',
            transcriptProvenance: 'none',
          },
        ];
      },
    };

    const app = createApp(env, {
      aiProviderAdapter: mockGemma,
      geminiAdapter: mockGemini,
      youtubeAdapter: mockYouTube,
    });
    const token = signLearner();

    // Verify all 5 declarative 3D scene templates (Java Classes, Inheritance, Polymorphism, DB, Networks)
    for (const [topic, expectedType] of [
      ['Classes and Objects', 'java_classes_objects'],
      ['Inheritance', 'java_inheritance'],
      ['Polymorphism', 'java_polymorphism'],
      ['Database Design', 'database_concepts'],
      ['Computer Networks', 'computer_networks'],
    ] as const) {
      const sceneRes = await request(app)
        .get(`/api/v1/remedial/scenes/${encodeURIComponent(topic)}`)
        .set('Authorization', `Bearer ${token}`);
      expect(sceneRes.status).toBe(200);
      expect(sceneRes.body.scene.sceneType).toBe(expectedType);
      expect(sceneRes.body.scene.stages.length).toBeGreaterThanOrEqual(2);
    }

    // Complete Java OOP lesson & submit assessment to generate Inheritance To-Do
    const lessonRes = await request(app)
      .post('/api/v1/lessons/les-java-oop/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: 'course-ts-fullstack' });
    const sessionId = lessonRes.body.session.id as string;

    await request(app)
      .post(`/api/v1/lessons/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${token}`);

    const genRes = await request(app)
      .post(`/api/v1/assessments/post-lesson/from-session/${sessionId}`)
      .set('Authorization', `Bearer ${token}`);
    const answers = genRes.body.assessment.questions.map((q: { id: string }) => ({
      questionId: q.id,
      textAnswer: 'wrong',
      timeSpentSeconds: 10,
    }));
    await request(app)
      .post(`/api/v1/assessments/post-lesson/${genRes.body.assessment.id}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalTimeSeconds: 300, answers });

    const todosRes = await request(app)
      .get('/api/v1/remedial/todos/me')
      .set('Authorization', `Bearer ${token}`);
    const inheritanceTask = todosRes.body.todos.find(
      (t: { topicName: string }) => t.topicName === 'Inheritance',
    );

    // Trigger adaptive teaching -> returns Java Inheritance 3D scene + top 2 ranked YouTube videos
    const teachRes = await request(app)
      .post(`/api/v1/remedial/todos/${inheritanceTask.id}/teach`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(teachRes.status).toBe(200);
    expect(teachRes.body.step.sceneInstruction.sceneType).toBe('java_inheritance');
    expect(teachRes.body.step.sceneInstruction.stages.length).toBe(3);
    expect(seenYouTubeQuery).toContain('Car Vehicle analogy');
    expect(teachRes.body.step.videos).toHaveLength(2);
    expect(teachRes.body.step.videos[0].videoId).toBe('vid-inh-1');
    // Never invent views/likes/comments
    expect(teachRes.body.step.videos[0].viewCount).toBeUndefined();
    expect(teachRes.body.step.videos[0].likeCount).toBeUndefined();
  });

  it('gracefully falls back when YouTube fails without blocking AI teacher or 3D visualization', async () => {
    const failingYouTube: YouTubeAdapter = {
      isConfigured: () => true,
      searchVideos: async () => {
        throw new Error('YouTube quota exceeded');
      },
    };

    const offlineGemma: AIProviderAdapter = {
      id: 'ollama-gemma',
      model: 'gemma3:4b',
      isConfigured: () => false,
      generate: async () => {
        throw new Error('offline');
      },
    };

    const app = createApp(env, {
      aiProviderAdapter: offlineGemma,
      youtubeAdapter: failingYouTube,
    });
    const token = signLearner('fallback-user-1');

    const lessonRes = await request(app)
      .post('/api/v1/lessons/les-java-oop/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: 'course-ts-fullstack' });
    const sessionId = lessonRes.body.session.id as string;

    await request(app)
      .post(`/api/v1/lessons/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${token}`);

    const genRes = await request(app)
      .post(`/api/v1/assessments/post-lesson/from-session/${sessionId}`)
      .set('Authorization', `Bearer ${token}`);
    const answers = genRes.body.assessment.questions.map((q: { id: string }) => ({
      questionId: q.id,
      textAnswer: 'wrong',
      timeSpentSeconds: 10,
    }));
    await request(app)
      .post(`/api/v1/assessments/post-lesson/${genRes.body.assessment.id}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalTimeSeconds: 300, answers });

    const todosRes = await request(app)
      .get('/api/v1/remedial/todos/me')
      .set('Authorization', `Bearer ${token}`);
    const polyTask = todosRes.body.todos.find(
      (t: { topicName: string }) => t.topicName === 'Polymorphism',
    );

    const teachRes = await request(app)
      .post(`/api/v1/remedial/todos/${polyTask.id}/teach`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(teachRes.status).toBe(200);
    expect(teachRes.body.step.sceneInstruction.sceneType).toBe('java_polymorphism');
    expect(teachRes.body.step.videoStatus).toBe('unavailable');
    expect(teachRes.body.step.videos).toEqual([]);
    expect(teachRes.body.step.videoFallbackMessage).toContain('temporarily unavailable');
  });
});
