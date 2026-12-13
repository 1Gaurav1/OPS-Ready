const READINESS_CHECKS = [
  {
    key: 'ownership',
    label: 'Service Ownership',
    category: 'ownership',
    maxPoints: 15,
    severity: 'high',
    findingTitle: 'Service ownership is not assigned',
    findingDescription:
      'No owning engineer or team is assigned to this service, delaying accountability during incidents.',
    recommendedAction:
      'Assign a primary owner or owning engineering team (owner / ownerTeam) in the Service Registry.',
    evaluate(service) {
      const hasOwner = Boolean(
        (service.owner && service.owner.trim()) ||
          (service.ownerTeam && service.ownerTeam.trim())
      );
      return {
        passed: hasOwner,
        reason: hasOwner
          ? `Owned by ${service.owner?.trim() || service.ownerTeam?.trim()}.`
          : 'Missing primary service owner or owning team.',
      };
    },
  },
  {
    key: 'monitoring',
    label: 'Monitoring Configuration',
    category: 'monitoring',
    maxPoints: 20,
    severity: 'critical',
    findingTitle: 'Production monitoring is not configured',
    findingDescription:
      'Service metrics, latency, and error-rate monitoring are marked as unconfigured, creating blind spots.',
    recommendedAction:
      'Configure metrics dashboards and alerting thresholds (CPU, memory, latency, error rate) and mark monitoring as configured.',
    evaluate(service) {
      const passed = service.monitoringConfigured === true;
      return {
        passed,
        reason: passed
          ? 'Monitoring and telemetry collection are enabled.'
          : 'Monitoring configuration is disabled or unverified.',
      };
    },
  },
  {
    key: 'health_check',
    label: 'Health Check Endpoint',
    category: 'health_check',
    maxPoints: 15,
    severity: 'critical',
    findingTitle: 'Health check endpoint missing',
    findingDescription:
      'No health check URL is registered, preventing automated readiness and liveness verification.',
    recommendedAction:
      'Expose a lightweight /health endpoint verifying core dependencies and register its URL.',
    evaluate(service) {
      const raw = (service.healthCheckUrl || '').trim();
      const passed = isValidEndpointOrPath(raw);
      return {
        passed,
        reason: passed
          ? `Health endpoint registered at ${raw}.`
          : 'Health check endpoint URL is missing or invalid.',
      };
    },
  },
  {
    key: 'runbook',
    label: 'Incident Runbook',
    category: 'runbook',
    maxPoints: 15,
    severity: 'high',
    findingTitle: 'Incident response runbook missing',
    findingDescription:
      'No incident runbook URL is linked for on-call responders troubleshooting service degradations.',
    recommendedAction:
      'Publish an incident runbook covering symptoms, diagnostics, and mitigation steps, then link the runbook URL.',
    evaluate(service) {
      const raw = (service.runbookUrl || '').trim();
      const passed = isValidHttpUrl(raw);
      return {
        passed,
        reason: passed
          ? `Runbook linked at ${raw}.`
          : 'Incident runbook URL is missing or not a valid HTTP(S) URL.',
      };
    },
  },
  {
    key: 'rollback',
    label: 'Rollback Instructions',
    category: 'rollback',
    maxPoints: 15,
    severity: 'critical',
    findingTitle: 'Rollback documentation missing',
    findingDescription:
      'No rollback procedure is documented, increasing mean time to recovery (MTTR) after faulty releases.',
    recommendedAction:
      'Document and verify step-by-step rollback instructions for production deployments.',
    evaluate(service) {
      const text = (service.rollbackInstructions || '').trim();
      const passed = text.length > 0;
      return {
        passed,
        reason: passed
          ? 'Rollback procedure is documented.'
          : 'Rollback instructions have not been documented.',
      };
    },
  },
  {
    key: 'deployment',
    label: 'Deployment Pipeline',
    category: 'deployment',
    maxPoints: 10,
    severity: 'medium',
    findingTitle: 'Automated deployment pipeline not configured',
    findingDescription:
      'CI/CD deployment automation is not marked as configured, raising the risk of manual release errors.',
    recommendedAction:
      'Set up an automated CI/CD pipeline with pre-deployment checks and mark deployment pipeline as configured.',
    evaluate(service) {
      const passed = service.deploymentPipelineConfigured === true;
      return {
        passed,
        reason: passed
          ? 'Automated CI/CD deployment pipeline is configured.'
          : 'Automated deployment pipeline is not configured.',
      };
    },
  },
  {
    key: 'alerting',
    label: 'Alert Escalation Contact',
    category: 'alerting',
    maxPoints: 10,
    severity: 'high',
    findingTitle: 'Alert escalation contact missing',
    findingDescription:
      'No pager, Slack channel, or escalation email is defined for critical production alerts.',
    recommendedAction:
      'Specify an on-call escalation contact (email, Slack handle, or PagerDuty target).',
    evaluate(service) {
      const hasContact = Boolean(
        (service.alertContact && service.alertContact.trim()) ||
          (service.contactEmail && service.contactEmail.trim())
      );
      return {
        passed: hasContact,
        reason: hasContact
          ? `Escalation target: ${service.alertContact?.trim() || service.contactEmail?.trim()}.`
          : 'No alert escalation contact or on-call channel is configured.',
      };
    },
  },
];

function isValidHttpUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidEndpointOrPath(value) {
  if (!value) return false;
  if (value.startsWith('/')) {
    return value.length > 1 && !/\s/.test(value);
  }
  return isValidHttpUrl(value);
}

function classifyScore(score) {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 50) return 'Needs Attention';
  return 'Critical';
}

function evaluateServiceReadiness(service) {
  if (!service || typeof service !== 'object') {
    throw new Error('Service object is required for readiness evaluation.');
  }

  let score = 0;
  let passedChecks = 0;
  const checkResults = [];
  const failedChecks = [];

  for (const check of READINESS_CHECKS) {
    const outcome = check.evaluate(service);
    const pointsEarned = outcome.passed ? check.maxPoints : 0;

    if (outcome.passed) {
      passedChecks += 1;
      score += pointsEarned;
    } else {
      failedChecks.push({
        checkKey: check.key,
        title: check.findingTitle,
        description: check.findingDescription,
        category: check.category,
        severity: check.severity,
        recommendedAction: check.recommendedAction,
      });
    }

    checkResults.push({
      key: check.key,
      label: check.label,
      passed: outcome.passed,
      pointsEarned,
      maxPoints: check.maxPoints,
      reason: outcome.reason,
    });
  }

  return {
    score,
    classification: classifyScore(score),
    passedChecks,
    totalChecks: READINESS_CHECKS.length,
    checkResults,
    failedChecks,
  };
}

function getRubricDefinition() {
  return READINESS_CHECKS.map(({ key, label, category, maxPoints, severity }) => ({
    key,
    label,
    category,
    maxPoints,
    severity,
  }));
}

module.exports = {
  READINESS_CHECKS,
  classifyScore,
  evaluateServiceReadiness,
  getRubricDefinition,
};
