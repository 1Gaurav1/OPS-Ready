import { createRequire } from 'node:module';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/opsready_test';
process.env.JWT_SECRET = 'opsready-test-secret-key-minimum-32-characters';

const require = createRequire(import.meta.url);
const request = require('supertest');
const { connectDB, disconnectDB } = require('../config/db');
const createApp = require('../app');
const { Audit, Finding, Organization, Service, User } = require('../models');

const app = createApp();

async function registerAgent(email, organizationName) {
  const agent = request.agent(app).set('Origin', 'http://localhost:5173');
  const res = await agent.post('/api/auth/register').send({
    name: 'Platform Engineer',
    email,
    password: 'Password123!',
    organizationName,
  });
  expect(res.status).toBe(201);
  return { agent, user: res.body.user };
}

describe('Services, Audits, Findings, Dashboard & Reports API', () => {
  beforeAll(async () => {
    await connectDB(process.env.MONGO_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      Finding.deleteMany({}),
      Audit.deleteMany({}),
      Service.deleteMany({}),
      User.deleteMany({}),
      Organization.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await Promise.all([
      Finding.deleteMany({}),
      Audit.deleteMany({}),
      Service.deleteMany({}),
      User.deleteMany({}),
      Organization.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('supports full Service CRUD, automatic audit scoring, and prevents duplicate open findings', async () => {
    const { agent } = await registerAgent('sre1@opsready.dev', 'Org Alpha');

    // Create incomplete service (only owner + monitoring = 35 pts -> Critical)
    const createRes = await agent.post('/api/services').send({
      name: 'Payments API',
      owner: 'Payments Team',
      environment: 'production',
      technology: 'Node.js / Express',
      monitoringConfigured: true,
      deploymentPipelineConfigured: false,
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.service.name).toBe('Payments API');
    expect(createRes.body.audit.score).toBe(35);
    expect(createRes.body.audit.classification).toBe('Critical');

    const serviceId = createRes.body.service._id;
    const initialFindingsCount = createRes.body.service.openFindingsCount;
    expect(initialFindingsCount).toBe(5); // 7 total - 2 passed = 5 missing

    // Re-running audit must store new Audit snapshot WITHOUT duplicating open findings
    const reauditRes = await agent.post(`/api/services/${serviceId}/audit`);
    expect(reauditRes.status).toBe(201);
    expect(reauditRes.body.createdFindingsCount).toBe(0);
    expect(reauditRes.body.openFindingsCount).toBe(5);

    // Verify audit history has 2 entries
    const detailRes = await agent.get(`/api/services/${serviceId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.audits).toHaveLength(2);
    expect(detailRes.body.findings).toHaveLength(5);

    // Update service to satisfy all remaining checks -> 100 pts & auto-resolve findings
    const updateRes = await agent.put(`/api/services/${serviceId}`).send({
      healthCheckUrl: 'https://payments.example.com/health',
      runbookUrl: 'https://docs.example.com/runbooks/payments',
      rollbackInstructions: 'kubectl rollout undo deployment/payments',
      deploymentPipelineConfigured: true,
      alertContact: '#oncall-payments',
    });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.recalculated).toBe(true);
    expect(updateRes.body.audit.score).toBe(100);
    expect(updateRes.body.audit.classification).toBe('Excellent');
    expect(updateRes.body.service.openFindingsCount).toBe(0);

    // List & filter services
    const listRes = await agent
      .get('/api/services')
      .query({ environment: 'production', readiness: 'Excellent', q: 'Payments' });
    expect(listRes.status).toBe(200);
    expect(listRes.body.services).toHaveLength(1);

    // Delete service and verify cascading cleanup
    const deleteRes = await agent.delete(`/api/services/${serviceId}`);
    expect(deleteRes.status).toBe(200);
    expect(await Audit.countDocuments({ service: serviceId })).toBe(0);
    expect(await Finding.countDocuments({ service: serviceId })).toBe(0);
  });

  it('rejects malformed ObjectIds and invalid service payloads', async () => {
    const { agent } = await registerAgent('sre2@opsready.dev', 'Org Beta');

    const badIdRes = await agent.get('/api/services/not-a-valid-id');
    expect(badIdRes.status).toBe(400);

    const badDeleteIdRes = await agent.delete('/api/services/not-a-valid-id');
    expect(badDeleteIdRes.status).toBe(400);

    const badPayloadRes = await agent.post('/api/services').send({
      name: 'X',
      healthCheckUrl: 'invalid-url',
    });
    expect(badPayloadRes.status).toBe(400);
  });

  it('paginates service results and returns the total matching count', async () => {
    const { agent, user } = await registerAgent('pagination@opsready.dev', 'Pagination Org');
    const organizationId = user.organization.id;

    await Service.create([
      { name: 'Service One', organization: organizationId },
      { name: 'Service Two', organization: organizationId },
      { name: 'Service Three', organization: organizationId },
    ]);

    const response = await agent.get('/api/services').query({ page: 2, limit: 1 });

    expect(response.status).toBe(200);
    expect(response.body.services).toHaveLength(1);
    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 1,
      total: 3,
      totalPages: 3,
    });
  });

  it('enforces organization isolation across services, findings, and audits', async () => {
    const { agent: agentA } = await registerAgent('a@org-a.dev', 'Org A');
    const { agent: agentB } = await registerAgent('b@org-b.dev', 'Org B');

    const created = await agentA.post('/api/services').send({
      name: 'Auth Service',
      environment: 'production',
    });
    const serviceId = created.body.service._id;
    const auditId = created.body.audit._id;
    const findingId = created.body.audit.findings[0]._id;

    expect((await agentB.get(`/api/services/${serviceId}`)).status).toBe(403);
    expect((await agentB.put(`/api/services/${serviceId}`).send({ owner: 'Hijack' })).status).toBe(403);
    expect((await agentB.delete(`/api/services/${serviceId}`)).status).toBe(403);
    expect((await agentB.post(`/api/services/${serviceId}/audit`)).status).toBe(403);
    expect((await agentB.get(`/api/audits/${auditId}`)).status).toBe(403);
    expect((await agentB.get(`/api/findings/${findingId}`)).status).toBe(403);
    expect(
      (await agentB.patch(`/api/findings/${findingId}/status`).send({ status: 'resolved' })).status
    ).toBe(403);
  });

  it('aggregates real dashboard data, manages finding statuses, and exports PDF reports', async () => {
    const { agent } = await registerAgent('sre3@opsready.dev', 'Org Gamma');

    const svcRes = await agent.post('/api/services').send({
      name: 'Billing Worker',
      owner: 'Billing Team',
      environment: 'staging',
    });
    const auditId = svcRes.body.audit._id;

    // Findings list & status transition
    const findingsList = await agent.get('/api/findings').query({ severity: 'critical' });
    expect(findingsList.status).toBe(200);
    expect(findingsList.body.findings.length).toBeGreaterThan(0);

    const targetFindingId = findingsList.body.findings[0]._id;
    const patchRes = await agent
      .patch(`/api/findings/${targetFindingId}/status`)
      .send({ status: 'in_progress' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.finding.status).toBe('in_progress');

    // Dashboard summary
    const dashRes = await agent.get('/api/dashboard/summary');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.stats.totalServices).toBe(1);
    expect(dashRes.body.stats.averageReadinessScore).toBe(15);
    expect(dashRes.body.stats.criticalFindings).toBeGreaterThan(0);
    expect(dashRes.body.servicesByEnvironment.find((e) => e.key === 'staging').count).toBe(1);

    // JSON report
    const jsonReport = await agent.get(`/api/audits/${auditId}/report`);
    expect(jsonReport.status).toBe(200);
    expect(jsonReport.body.report.service.name).toBe('Billing Worker');

    // PDF report
    const pdfRes = await agent
      .get(`/api/audits/${auditId}/report?format=pdf`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.toString('utf8', 0, 5)).toBe('%PDF-');
  });
});
