import { createRequire } from 'node:module';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/opsready_test';
process.env.JWT_SECRET = 'opsready-test-secret-key-minimum-32-characters';

const require = createRequire(import.meta.url);
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { connectDB, disconnectDB } = require('../config/db');
const createApp = require('../app');
const { Organization, User } = require('../models');
const { assertOrganizationAccess } = require('../middleware/authMiddleware');

const app = createApp();

function requestWithOrigin() {
  return request.agent(app).set('Origin', 'http://localhost:5173');
}

describe('Authentication & Security API', () => {
  beforeAll(async () => {
    await connectDB(process.env.MONGO_URI);
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Organization.deleteMany({});
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Organization.deleteMany({});
    await disconnectDB();
  });

  it('registers a user, creates an organization, sets HttpOnly cookie, and hides passwordHash', async () => {
    const res = await requestWithOrigin().post('/api/auth/register').send({
      name: 'Akash Singh',
      email: 'akash@opsready.dev',
      password: 'Password123!',
      organizationName: 'Frigga Platform Ops',
    });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('success');
    expect(res.body.user.email).toBe('akash@opsready.dev');
    expect(res.body.user.role).toBe('admin');
    expect(res.body.user.organization.name).toBe('Frigga Platform Ops');
    expect(res.body.user.passwordHash).toBeUndefined();

    const setCookie = res.headers['set-cookie'];
    expect(setCookie).toBeDefined();
    expect(setCookie[0]).toContain('opsready_token=');
    expect(setCookie[0]).toContain('HttpOnly');
  });

  it('rejects duplicate email registration with 409', async () => {
    await requestWithOrigin().post('/api/auth/register').send({
      name: 'First User',
      email: 'dup@opsready.dev',
      password: 'Password123!',
      organizationName: 'Org One',
    });

    const res = await requestWithOrigin().post('/api/auth/register').send({
      name: 'Second User',
      email: 'dup@opsready.dev',
      password: 'Password123!',
      organizationName: 'Org Two',
    });

    expect(res.status).toBe(409);
    expect(res.body.status).toBe('error');
  });

  it('validates registration payload and rejects weak passwords', async () => {
    const res = await requestWithOrigin().post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
      organizationName: '',
    });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  it('logs in with valid credentials and accesses protected /api/auth/me', async () => {
    const agent = requestWithOrigin();

    await agent.post('/api/auth/register').send({
      name: 'SRE Lead',
      email: 'sre@opsready.dev',
      password: 'StrongPassword99',
      organizationName: 'Reliability Guild',
    });

    await agent.post('/api/auth/logout');

    const unauthRes = await agent.get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const loginRes = await agent.post('/api/auth/login').send({
      email: 'sre@opsready.dev',
      password: 'StrongPassword99',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe('sre@opsready.dev');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.organization.name).toBe('Reliability Guild');
  });

  it('rejects invalid login password and tampered JWT', async () => {
    await requestWithOrigin().post('/api/auth/register').send({
      name: 'Test Engineer',
      email: 'eng@opsready.dev',
      password: 'ValidPassword123',
      organizationName: 'Core Infra',
    });

    const badLogin = await requestWithOrigin().post('/api/auth/login').send({
      email: 'eng@opsready.dev',
      password: 'WrongPassword123',
    });
    expect(badLogin.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', ['opsready_token=tampered.jwt.token']);
    expect(badTokenRes.status).toBe(401);
  });

  it('rejects expired JWT tokens with 401', async () => {
    const expiredToken = jwt.sign(
      { sub: '65f000000000000000000001', org: '65f000000000000000000002', role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`opsready_token=${expiredToken}`]);

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired/i);
  });

  it('enforces organization isolation via assertOrganizationAccess', () => {
    expect(() =>
      assertOrganizationAccess('65f000000000000000000001', '65f000000000000000000002')
    ).toThrow(/Forbidden/);
  });
});
