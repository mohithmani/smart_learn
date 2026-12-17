import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryAuthRepository } from '../modules/auth/auth.repository.js';
import { InMemoryLearnerProfileRepository } from '../modules/learner-profiles/learnerProfile.repository.js';

describe('Learner Profile & 10-Stream Onboarding API', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function setupApp() {
    return createApp(env, {
      authRepository: new InMemoryAuthRepository(),
      learnerProfileRepository: new InMemoryLearnerProfileRepository(),
    });
  }

  async function registerAndLogin(app: ReturnType<typeof createApp>, email: string) {
    await request(app).post('/api/v1/auth/register').send({
      email,
      password: 'Password123',
      displayName: 'Learner',
    });
    const login = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123',
    });
    return login.body.accessToken as string;
  }

  it('lists all 10 initial streams, specializations, and careers', async () => {
    const app = setupApp();

    const streamsRes = await request(app).get('/api/v1/catalog/streams');
    expect(streamsRes.status).toBe(200);
    expect(streamsRes.body.streams).toHaveLength(10);

    const specRes = await request(app).get(
      '/api/v1/catalog/streams/stream-computer-science/specializations',
    );
    expect(specRes.status).toBe(200);
    expect(specRes.body.specializations.length).toBeGreaterThan(0);

    const careerRes = await request(app).get(
      `/api/v1/catalog/specializations/${specRes.body.specializations[0].id}/careers`,
    );
    expect(careerRes.status).toBe(200);
    expect(careerRes.body.careers.length).toBeGreaterThan(0);
  });

  it('persists stream-led and standalone learner profiles and requires authentication', async () => {
    const app = setupApp();

    const unauthRes = await request(app).get('/api/v1/learners/me/profile');
    expect(unauthRes.status).toBe(401);

    const token = await registerAndLogin(app, 'onboard@example.com');

    // Stream-led onboarding
    const putStream = await request(app)
      .put('/api/v1/learners/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        locale: 'en-US',
        timezone: 'America/New_York',
        preferredLanguage: 'en',
        educationLevel: 'undergraduate',
        standaloneMode: false,
        streamId: 'stream-computer-science',
        specializationId: 'spec-cs-software-ai',
        careerPathId: 'career-fullstack-ai-eng',
        careerPurpose: 'Become a full-stack AI engineer',
        weeklyHoursTarget: 10,
        accessibility: {
          captionsEnabled: true,
          lowBandwidthMode: true,
        },
      });
    expect(putStream.status).toBe(200);
    expect(putStream.body.profile.streamId).toBe('stream-computer-science');
    expect(putStream.body.profile.accessibility.lowBandwidthMode).toBe(true);

    // Switch to standalone mode without forcing a stream
    const putStandalone = await request(app)
      .put('/api/v1/learners/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        standaloneMode: true,
        careerPurpose: 'Learn Python independently',
      });
    expect(putStandalone.status).toBe(200);
    expect(putStandalone.body.profile.standaloneMode).toBe(true);
    expect(putStandalone.body.profile.streamId).toBeNull();
  });

  it('retrieves auto-synced resume info, persists manual edits, and does not overwrite manual data on profile sync', async () => {
    const app = setupApp();
    const token = await registerAndLogin(app, 'resume.learner@example.com');

    await request(app)
      .put('/api/v1/learners/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        standaloneMode: false,
        streamId: 'stream-computer-science',
        specializationId: 'spec-cs-mern',
        careerPurpose: 'Build production MERN apps',
        weeklyHoursTarget: 18,
      });

    const initialResume = await request(app)
      .get('/api/v1/learners/me/resume')
      .set('Authorization', `Bearer ${token}`);
    expect(initialResume.status).toBe(200);
    expect(initialResume.body.auto.fullName).toBe('Learner');
    expect(initialResume.body.auto.email).toBe('resume.learner@example.com');
    expect(initialResume.body.auto.specializationName).toBe('MERN Stack Development');
    expect(initialResume.body.auto.courses[0].status).toBe('in_progress');
    expect(initialResume.body.auto.autoSkills.length).toBeGreaterThan(0);

    const patchRes = await request(app)
      .patch('/api/v1/learners/me/resume')
      .set('Authorization', `Bearer ${token}`)
      .send({
        personal: { phoneNumber: '+91 9876500000', location: 'Coimbatore' },
        education: {
          institutionName: 'SECE',
          degreeOrCourse: 'B.E. CSE',
          academicYear: '2nd Year',
        },
        careerObjective: 'Seeking full-stack engineering internships.',
        skills: { programmingLanguages: ['TypeScript', 'JavaScript'] },
        certifications: [{ id: 'c1', name: 'MERN Foundations', issuer: 'Focusly' }],
        projects: [
          {
            id: 'p1',
            name: 'Focusly Workspace',
            description: 'Adaptive LMS',
            technologies: ['React', 'Express'],
          },
        ],
        careerPreferences: { targetJobRole: 'MERN Stack Developer' },
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.manual.personal.location).toBe('Coimbatore');
    expect(patchRes.body.manual.projects).toHaveLength(1);

    // Updating LearnerProfile via PUT /me/profile preserves manual resume data
    await request(app)
      .put('/api/v1/learners/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        standaloneMode: false,
        streamId: 'stream-computer-science',
        specializationId: 'spec-cs-mern',
        careerPurpose: 'Updated goal',
        weeklyHoursTarget: 21,
      });

    const reloaded = await request(app)
      .get('/api/v1/learners/me/resume')
      .set('Authorization', `Bearer ${token}`);
    expect(reloaded.status).toBe(200);
    expect(reloaded.body.auto.careerPurpose).toBe('Updated goal');
    expect(reloaded.body.manual.personal.location).toBe('Coimbatore');
    expect(reloaded.body.manual.careerObjective).toBe(
      'Seeking full-stack engineering internships.',
    );
    expect(reloaded.body.manual.projects).toHaveLength(1);
  });
});
