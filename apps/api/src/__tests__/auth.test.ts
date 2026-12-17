import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadApiEnv } from '../config/env.js';
import { InMemoryAuthRepository } from '../modules/auth/auth.repository.js';

describe('Authentication & Authorization API (/api/v1/auth)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function setupApp() {
    const repo = new InMemoryAuthRepository();
    const app = createApp(env, { authRepository: repo });
    return { app, repo };
  }

  it('registers a user, verifies email, logs in, rotates refresh token, and logs out', async () => {
    const { app } = setupApp();

    // 1. Register
    const regRes = await request(app).post('/api/v1/auth/register').send({
      email: 'Amina@Example.com',
      password: 'Password123',
      displayName: 'Amina',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.email).toBe('amina@example.com');
    expect(regRes.body.user.emailVerified).toBe(false);
    expect(regRes.body.user.passwordHash).toBeUndefined();
    expect(regRes.body.verificationToken).toBeTypeOf('string');

    // Duplicate registration rejected
    const dupRes = await request(app).post('/api/v1/auth/register').send({
      email: 'amina@example.com',
      password: 'Password123',
      displayName: 'Amina',
    });
    expect(dupRes.status).toBe(409);

    // 2. Verify Email
    const verifyRes = await request(app).post('/api/v1/auth/verify-email').send({
      token: regRes.body.verificationToken,
    });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.verified).toBe(true);

    // 3. Login
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'amina@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.accessToken).toBeTypeOf('string');
    expect(loginRes.body.user.emailVerified).toBe(true);
    const cookies = loginRes.headers['set-cookie'] as unknown as string[] | undefined;
    expect(
      cookies?.some((c) => c.startsWith('focusly_refresh_token=') && c.includes('HttpOnly')),
    ).toBe(true);

    // 4. GET /auth/me with Bearer token
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('amina@example.com');

    // 5. RBAC blocks learner from admin-check
    const adminCheckRes = await request(app)
      .get('/api/v1/auth/admin-check')
      .set('Authorization', `Bearer ${loginRes.body.accessToken}`);
    expect(adminCheckRes.status).toBe(403);

    // 6. Refresh token rotation
    const refreshRes = await agent.post('/api/v1/auth/refresh');
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toBeTypeOf('string');

    // 7. Logout revokes session
    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogoutRefresh = await agent.post('/api/v1/auth/refresh');
    expect(afterLogoutRefresh.status).toBe(401);
  });

  it('supports forgot-password and reset-password flow', async () => {
    const { app } = setupApp();

    await request(app).post('/api/v1/auth/register').send({
      email: 'reset@example.com',
      password: 'OldPassword123',
      displayName: 'Reset User',
    });

    const forgotRes = await request(app).post('/api/v1/auth/forgot-password').send({
      email: 'reset@example.com',
    });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.resetToken).toBeTypeOf('string');

    const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
      token: forgotRes.body.resetToken,
      newPassword: 'NewPassword456',
    });
    expect(resetRes.status).toBe(200);

    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'reset@example.com',
      password: 'OldPassword123',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'reset@example.com',
      password: 'NewPassword456',
    });
    expect(newLogin.status).toBe(200);
  });

  it('returns 501 boundary for unconfigured Google OAuth', async () => {
    const { app } = setupApp();
    const statusRes = await request(app).get('/api/v1/auth/google/status');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.configured).toBe(false);

    const oauthRes = await request(app).post('/api/v1/auth/google').send({});
    expect(oauthRes.status).toBe(501);
  });
});
