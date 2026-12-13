import { createRequire } from 'node:module';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/opsready_test';
process.env.JWT_SECRET = 'opsready-test-secret-key-minimum-32-characters';

const require = createRequire(import.meta.url);
const request = require('supertest');
const { connectDB, disconnectDB } = require('../config/db');
const createApp = require('../app');

const app = createApp();

describe('Health & Error Handling API', () => {
  beforeAll(async () => {
    await connectDB(process.env.MONGO_URI);
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('GET /api/health returns connected status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
    expect(res.body.service).toBe('opsready-api');
  });

  it('returns structured 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.status).toBe('error');
    expect(res.body.message).toContain('Route not found');
  });
});
