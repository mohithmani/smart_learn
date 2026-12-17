import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryCatalogueRepository } from '../modules/catalogue/catalogue.repository.js';
import { InMemoryMasteryRepository } from '../modules/mastery/mastery.repository.js';
import { InMemoryRemedialRepository } from '../modules/remedial/remedial.repository.js';
import { InMemoryRoadmapRepository } from '../modules/roadmaps/roadmap.repository.js';
import { InMemoryRoutineAndAchievementsRepository } from '../modules/roadmaps/routineAndAchievements.repository.js';
import { DEMO_TARGET_EMAIL, ensureDemoAccountSeeded } from '../modules/demo/demoAccountSeed.js';
import type { LearnerProfileRepository } from '../modules/learner-profiles/learnerProfile.repository.js';
import type { LearnerProfile, LearnerProfileInput } from '@focusly/shared';

describe('Daily Goals & Routines + Achievements API', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function setupApp() {
    return createApp(env, {
      catalogueRepository: new InMemoryCatalogueRepository(),
      masteryRepository: new InMemoryMasteryRepository(),
      roadmapRepository: new InMemoryRoadmapRepository(),
      routineAndAchievementsRepository: new InMemoryRoutineAndAchievementsRepository(),
    });
  }

  function signLearner(userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('enforces minimum 3 daily hours per selected course and generates daily routine when sufficient', async () => {
    const app = setupApp();
    const token = signLearner('learner-daily-1');

    // 2 courses selected with only 5 daily hours -> rejected (needs 6+)
    const insufficient = await request(app)
      .post('/api/v1/roadmaps/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        courseIds: ['spec-cs-mern', 'spec-cs-aiml'],
        dailyHours: 5,
      });

    expect(insufficient.status).toBe(400);
    expect(insufficient.body.error).toMatch(/not sufficient/i);

    // 2 courses selected with 6 daily hours -> succeeds
    const sufficient = await request(app)
      .post('/api/v1/roadmaps/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        courseIds: ['spec-cs-mern', 'spec-cs-aiml'],
        dailyHours: 6,
      });

    expect(sufficient.status).toBe(201);
    expect(sufficient.body.roadmap.dailyHours).toBe(6);
    expect(sufficient.body.roadmap.courseIds).toEqual(['spec-cs-mern', 'spec-cs-aiml']);
  });

  it('tracks Daily Problem Solves Routine for CodeChef, LeetCode, and HackerRank', async () => {
    const app = setupApp();
    const token = signLearner('learner-daily-coding');

    const initialRes = await request(app)
      .get('/api/v1/achievements/daily-coding')
      .set('Authorization', `Bearer ${token}`);
    expect(initialRes.status).toBe(200);
    expect(initialRes.body.routine.targets.map((t: { platform: string }) => t.platform)).toEqual([
      'CodeChef',
      'LeetCode',
      'HackerRank',
    ]);

    const logRes = await request(app)
      .put('/api/v1/achievements/daily-coding')
      .set('Authorization', `Bearer ${token}`)
      .send({
        logSolve: {
          platform: 'LeetCode',
          problemTitle: 'Two Sum',
          difficulty: 'easy',
        },
      });
    expect(logRes.status).toBe(200);
    const leetcodeTarget = logRes.body.routine.targets.find(
      (t: { platform: string }) => t.platform === 'LeetCode',
    );
    expect(leetcodeTarget.solvedTodayCount).toBe(1);
    expect(logRes.body.routine.todayLog[0].problemTitle).toBe('Two Sum');

    // Connect LeetCode platform credentials (token never returned in plaintext)
    const connRes = await request(app)
      .post('/api/v1/achievements/daily-coding/platforms/connect')
      .set('Authorization', `Bearer ${token}`)
      .send({
        platform: 'LeetCode',
        usernameOrHandle: 'mohith_lc',
        credentialToken: 'lc-session-secret',
      });
    expect(connRes.status).toBe(200);
    const lcConn = connRes.body.routine.platformConnections.find(
      (c: { platform: string }) => c.platform === 'LeetCode',
    );
    expect(lcConn.included).toBe(true);
    expect(lcConn.syncStatus).toBe('connected');
    expect(JSON.stringify(connRes.body)).not.toContain('lc-session-secret');

    const syncRes = await request(app)
      .post('/api/v1/achievements/daily-coding/platforms/LeetCode/sync')
      .set('Authorization', `Bearer ${token}`);
    expect(syncRes.status).toBe(200);
  });

  it('tracks Unstop/Devpost/DoraHacks platform inclusion status, hackathons, events, and internships', async () => {
    const app = setupApp();
    const token = signLearner('learner-ach-1');

    const initial = await request(app)
      .get('/api/v1/achievements')
      .set('Authorization', `Bearer ${token}`);
    expect(initial.status).toBe(200);
    expect(initial.body.state.platformConnections).toHaveLength(3);
    expect(
      initial.body.state.platformConnections.every(
        (c: { included: boolean }) => c.included === false,
      ),
    ).toBe(true);

    // Syncing an un-included platform fails clearly
    const syncBeforeConnect = await request(app)
      .post('/api/v1/achievements/platforms/Unstop/sync')
      .set('Authorization', `Bearer ${token}`);
    expect(syncBeforeConnect.status).toBe(400);

    // Connect Unstop with handle + token (token never returned in plaintext)
    const connectRes = await request(app)
      .post('/api/v1/achievements/platforms/connect')
      .set('Authorization', `Bearer ${token}`)
      .send({
        platform: 'Unstop',
        usernameOrHandle: 'mohith_dev',
        credentialToken: 'secret-token-value',
      });
    expect(connectRes.status).toBe(200);
    const unstopConn = connectRes.body.state.platformConnections.find(
      (c: { platform: string }) => c.platform === 'Unstop',
    );
    expect(unstopConn.included).toBe(true);
    expect(unstopConn.syncStatus).toBe('connected');
    expect(JSON.stringify(connectRes.body)).not.toContain('secret-token-value');

    // Add hackathon, event, and internship
    const hackRes = await request(app)
      .post('/api/v1/achievements/hackathons')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Smart India Hackathon',
        platform: 'Unstop',
        date: '2026-11-15',
        status: 'finalist',
      });
    expect(hackRes.status).toBe(201);
    expect(hackRes.body.state.hackathons).toHaveLength(1);

    const evtRes = await request(app)
      .post('/api/v1/achievements/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Unstop Tech Sprint',
        category: 'coding_competition',
        organizer: 'Unstop',
        date: '2026-12-01',
      });
    expect(evtRes.status).toBe(201);
    expect(evtRes.body.state.eventsAndCompetitions).toHaveLength(1);

    // Connect Internshala for Events & Competitions
    const eventConnRes = await request(app)
      .post('/api/v1/achievements/event-platforms/connect')
      .set('Authorization', `Bearer ${token}`)
      .send({
        platform: 'Internshala',
        usernameOrHandle: 'mohith_internshala',
        credentialToken: 'internshala-secret',
      });
    expect(eventConnRes.status).toBe(200);
    const internshalaConn = eventConnRes.body.state.eventPlatformConnections.find(
      (c: { platform: string }) => c.platform === 'Internshala',
    );
    expect(internshalaConn.included).toBe(true);
    expect(internshalaConn.syncStatus).toBe('connected');
    expect(JSON.stringify(eventConnRes.body)).not.toContain('internshala-secret');

    const internRes = await request(app)
      .post('/api/v1/achievements/internships')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Acme Cloud Labs',
        role: 'Backend Intern',
        domain: 'Node.js & Cloud',
        duration: '3 months',
        startDate: '2026-06-01',
        status: 'completed',
      });
    expect(internRes.status).toBe(201);
    expect(internRes.body.state.internships).toHaveLength(1);

    // Connect Unstop for Internships Attended
    const internConnRes = await request(app)
      .post('/api/v1/achievements/internship-platforms/connect')
      .set('Authorization', `Bearer ${token}`)
      .send({
        platform: 'Unstop',
        usernameOrHandle: 'mohith_unstop_intern',
        credentialToken: 'unstop-intern-secret',
      });
    expect(internConnRes.status).toBe(200);
    const unstopInternConn = internConnRes.body.state.internshipPlatformConnections.find(
      (c: { platform: string }) => c.platform === 'Unstop',
    );
    expect(unstopInternConn.included).toBe(true);
    expect(unstopInternConn.syncStatus).toBe('connected');
    expect(JSON.stringify(internConnRes.body)).not.toContain('unstop-intern-secret');
  });

  it('seeds >=40% MERN progression, adaptive profile, linked platforms, and achievements only for DEMO_TARGET_EMAIL', async () => {
    const profiles = new Map<string, LearnerProfile>();
    const profileRepo: LearnerProfileRepository = {
      async findByUserId(userId: string) {
        return profiles.get(userId) ?? null;
      },
      async upsertByUserId(userId: string, input: LearnerProfileInput) {
        const now = new Date().toISOString();
        const record: LearnerProfile = {
          userId,
          ...input,
          streamId: input.streamId ?? null,
          specializationId: input.specializationId ?? null,
          careerPathId: input.careerPathId ?? null,
          updatedAt: now,
        };
        profiles.set(userId, record);
        return record;
      },
    };
    const masteryRepo = new InMemoryMasteryRepository();
    const roadmapRepo = new InMemoryRoadmapRepository();
    const remedialRepo = new InMemoryRemedialRepository();
    const routineAndAchievementsRepo = new InMemoryRoutineAndAchievementsRepository();

    const deps = {
      profileRepo,
      masteryRepo,
      roadmapRepo,
      remedialRepo,
      routineAndAchievementsRepo,
    };

    const otherSeeded = await ensureDemoAccountSeeded('user-other', 'other@example.com', deps);
    expect(otherSeeded).toBe(false);
    expect(await profileRepo.findByUserId('user-other')).toBeNull();
    expect(await roadmapRepo.listByUser('user-other')).toHaveLength(0);

    const demoSeeded = await ensureDemoAccountSeeded('user-mohith', DEMO_TARGET_EMAIL, deps);
    expect(demoSeeded).toBe(true);

    const profile = await profileRepo.findByUserId('user-mohith');
    expect(profile?.specializationId).toBe('spec-cs-mern');
    expect(profile?.weeklyHoursTarget).toBe(42);

    const roadmaps = await roadmapRepo.listByUser('user-mohith');
    expect(roadmaps).toHaveLength(1);
    const activeRoadmap = roadmaps[0]!;
    expect(activeRoadmap.dailyHours).toBe(6);
    const completedCount = activeRoadmap.items.filter((i) => i.status === 'completed').length;
    expect(completedCount).toBe(5);
    expect(completedCount / activeRoadmap.items.length).toBeGreaterThanOrEqual(0.4);

    const mastery = await masteryRepo.listByLearner('user-mohith');
    expect(mastery.length).toBeGreaterThanOrEqual(6);

    const adaptive = await remedialRepo.getProfile('user-mohith');
    expect(adaptive?.conceptsMastered).toHaveLength(5);
    expect(adaptive?.currentScorePercentage).toBe(85);

    const coding = await routineAndAchievementsRepo.getDailyCodingRoutine('user-mohith');
    expect(coding.platformConnections.every((c) => c.included)).toBe(true);
    expect(coding.todayLog.length).toBeGreaterThanOrEqual(10);

    const ach = await routineAndAchievementsRepo.getAchievements('user-mohith');
    expect(ach.platformConnections.every((c) => c.included)).toBe(true);
    expect(ach.eventPlatformConnections.every((c) => c.included)).toBe(true);
    expect(ach.internshipPlatformConnections.every((c) => c.included)).toBe(true);
    expect(ach.hackathons.length).toBeGreaterThanOrEqual(3);
    expect(ach.eventsAndCompetitions.length).toBeGreaterThanOrEqual(2);
    expect(ach.internships.length).toBeGreaterThanOrEqual(2);
  });
});
