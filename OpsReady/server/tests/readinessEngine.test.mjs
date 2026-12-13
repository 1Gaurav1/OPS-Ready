import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const {
  classifyScore,
  evaluateServiceReadiness,
} = require('../services/readinessEngine');

describe('Readiness Scoring Engine', () => {
  const completeService = {
    owner: 'Gaurav Sharma',
    monitoringConfigured: true,
    healthCheckUrl: 'https://payments.example.com/health',
    runbookUrl: 'https://docs.example.com/runbooks/payments',
    rollbackInstructions: 'Run kubectl rollout undo deployment/payments-api',
    deploymentPipelineConfigured: true,
    alertContact: '#oncall-payments',
  };

  it('scores 100 (Excellent) when all 7 operational requirements pass', () => {
    const result = evaluateServiceReadiness(completeService);

    expect(result.score).toBe(100);
    expect(result.classification).toBe('Excellent');
    expect(result.passedChecks).toBe(7);
    expect(result.totalChecks).toBe(7);
    expect(result.failedChecks).toHaveLength(0);
  });

  it('scores 0 (Critical) when all operational requirements are missing', () => {
    const result = evaluateServiceReadiness({});

    expect(result.score).toBe(0);
    expect(result.classification).toBe('Critical');
    expect(result.passedChecks).toBe(0);
    expect(result.totalChecks).toBe(7);
    expect(result.failedChecks).toHaveLength(7);
  });

  it('evaluates score boundaries accurately', () => {
    expect(classifyScore(100)).toBe('Excellent');
    expect(classifyScore(90)).toBe('Excellent');
    expect(classifyScore(89)).toBe('Good');
    expect(classifyScore(75)).toBe('Good');
    expect(classifyScore(74)).toBe('Needs Attention');
    expect(classifyScore(50)).toBe('Needs Attention');
    expect(classifyScore(49)).toBe('Critical');
    expect(classifyScore(0)).toBe('Critical');
  });

  it('is strictly deterministic across repeated evaluations', () => {
    const partialService = {
      owner: 'Core Team',
      monitoringConfigured: true,
      healthCheckUrl: '/health',
      deploymentPipelineConfigured: true,
    };

    const first = evaluateServiceReadiness(partialService);
    const second = evaluateServiceReadiness(partialService);

    expect(first).toEqual(second);
    // owner (15) + monitoring (20) + health_check (15) + deployment (10) = 60
    expect(first.score).toBe(60);
    expect(first.classification).toBe('Needs Attention');
  });

  it('deducts exact weights for individual missing checks', () => {
    const withoutMonitoring = { ...completeService, monitoringConfigured: false };
    expect(evaluateServiceReadiness(withoutMonitoring).score).toBe(80);

    const withoutRollback = { ...completeService, rollbackInstructions: '' };
    expect(evaluateServiceReadiness(withoutRollback).score).toBe(85);

    const withoutDeployment = {
      ...completeService,
      deploymentPipelineConfigured: false,
    };
    expect(evaluateServiceReadiness(withoutDeployment).score).toBe(90);
  });
});
