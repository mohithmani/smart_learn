import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';

describe('Career Opportunities & Cognitive Games (/api/v1/opportunities, /games)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signUser(role: 'learner' | 'admin', userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: [role] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('lists curated opportunities, saves for learner, and enforces admin/mentor RBAC on creation', async () => {
    const app = createApp(env);
    const learner = signUser('learner', 'learner-opp-1');
    const admin = signUser('admin', 'admin-opp-1');

    const listRes = await request(app)
      .get('/api/v1/opportunities?kind=hackathon')
      .set('Authorization', `Bearer ${learner}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.opportunities.length).toBeGreaterThanOrEqual(1);
    expect(listRes.body.opportunities[0].officialUrl).toContain('https://');

    const saveRes = await request(app)
      .post(`/api/v1/opportunities/${listRes.body.opportunities[0].id}/save`)
      .set('Authorization', `Bearer ${learner}`);
    expect(saveRes.status).toBe(200);

    const denied = await request(app)
      .post('/api/v1/opportunities/admin')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        title: 'Blocked',
        kind: 'hackathon',
        provider: 'Test',
        officialUrl: 'https://example.org',
        eligibility: 'All',
        expiresAt: '2027-01-01',
      });
    expect(denied.status).toBe(403);

    const created = await request(app)
      .post('/api/v1/opportunities/admin')
      .set('Authorization', `Bearer ${admin}`)
      .send({
        title: 'Youth Coding Olympiad',
        kind: 'competition',
        provider: 'Global CS Guild',
        officialUrl: 'https://example.org/olympiad',
        eligibility: 'Ages 15–22',
        expiresAt: '2027-05-01T00:00:00.000Z',
      });
    expect(created.status).toBe(201);
  });

  it('tracks optional non-clinical cognitive game participation without diagnostic claims', async () => {
    const app = createApp(env);
    const learner = signUser('learner', 'learner-game-1');

    const gamesRes = await request(app)
      .get('/api/v1/games')
      .set('Authorization', `Bearer ${learner}`);
    expect(gamesRes.status).toBe(200);
    expect(gamesRes.body.games[0].disclaimer).toContain('not a clinical');

    const playRes = await request(app)
      .post('/api/v1/games/game-pattern-recall/sessions')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        durationSeconds: 45,
        score: 90,
        skillFocus: 'Working Memory & Pattern Recognition',
      });
    expect(playRes.status).toBe(201);
    expect(playRes.body.participation.nonClinicalNote).toContain('no clinical or psychometric');
  });

  it('serves both embedded Mind Training YouTube videos and saves viewing & reflection progress', async () => {
    const app = createApp(env);
    const learner = signUser('learner', 'learner-mind-1');

    const videosRes = await request(app).get('/api/v1/games/mind-training/videos');
    expect(videosRes.status).toBe(200);
    expect(videosRes.body.videos).toHaveLength(2);
    expect(videosRes.body.videos.map((v: { embedUrl: string }) => v.embedUrl)).toEqual([
      'https://www.youtube.com/embed/4Vz6L8B73i4',
      'https://www.youtube.com/embed/8e3RC1L5V_Y',
    ]);
    expect(videosRes.body.videos[0].reflectionQuestions.length).toBeGreaterThanOrEqual(2);

    const saveRes = await request(app)
      .put('/api/v1/games/mind-training/videos/4Vz6L8B73i4/progress')
      .set('Authorization', `Bearer ${learner}`)
      .send({
        watchedCompleted: true,
        reflectionAnswers: {
          'v1-q1': 'Use 25-minute distraction-free study blocks.',
        },
      });
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.progress.watchedCompleted).toBe(true);
    expect(saveRes.body.progress.reflectionAnswers['v1-q1']).toContain('25-minute');

    const meRes = await request(app)
      .get('/api/v1/games/mind-training/progress/me')
      .set('Authorization', `Bearer ${learner}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.progress).toHaveLength(1);
    expect(meRes.body.progress[0].videoId).toBe('4Vz6L8B73i4');
  });
});
