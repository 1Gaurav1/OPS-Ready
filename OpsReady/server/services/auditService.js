const { Audit, Finding, Service } = require('../models');
const { assertOrganizationAccess } = require('../middleware/authMiddleware');
const AppError = require('../utils/AppError');
const { evaluateServiceReadiness } = require('./readinessEngine');

async function runServiceAudit({ service, organizationId, userId }) {
  const evaluation = evaluateServiceReadiness(service);

  const existingActiveFindings = await Finding.find({
    service: service._id,
    organization: organizationId,
    status: { $in: ['open', 'in_progress'] },
  });

  const activeByKey = new Map(
    existingActiveFindings.map((finding) => [finding.checkKey, finding])
  );

  const activeFindingIds = [];
  let createdFindingsCount = 0;
  let resolvedFindingsCount = 0;

  const failedByKey = new Map(
    evaluation.failedChecks.map((item) => [item.checkKey, item])
  );

  for (const failed of evaluation.failedChecks) {
    const existing = activeByKey.get(failed.checkKey);
    if (existing) {
      activeFindingIds.push(existing._id);
    } else {
      const created = await Finding.create({
        service: service._id,
        organization: organizationId,
        checkKey: failed.checkKey,
        title: failed.title,
        description: failed.description,
        category: failed.category,
        severity: failed.severity,
        status: 'open',
        recommendedAction: failed.recommendedAction,
      });
      activeFindingIds.push(created._id);
      createdFindingsCount += 1;
    }
  }

  // Automatically resolve active findings whose check now passes
  for (const existing of existingActiveFindings) {
    if (!failedByKey.has(existing.checkKey)) {
      existing.status = 'resolved';
      await existing.save();
      resolvedFindingsCount += 1;
    }
  }

  const audit = await Audit.create({
    service: service._id,
    organization: organizationId,
    score: evaluation.score,
    classification: evaluation.classification,
    passedChecks: evaluation.passedChecks,
    totalChecks: evaluation.totalChecks,
    checkResults: evaluation.checkResults,
    findings: activeFindingIds,
    triggeredBy: userId || undefined,
  });

  const populatedAudit = await Audit.findById(audit._id)
    .populate('service', 'name slug environment owner ownerTeam status')
    .populate('triggeredBy', 'name email')
    .populate('findings')
    .lean();

  return {
    audit: populatedAudit,
    openFindingsCount: activeFindingIds.length,
    createdFindingsCount,
    resolvedFindingsCount,
  };
}

async function runAuditForServiceId({ serviceId, organizationId, userId }) {
  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Service not found.', 404);
  }
  assertOrganizationAccess(service.organization, organizationId);

  return runServiceAudit({ service, organizationId, userId });
}

async function listAudits({ organizationId, serviceId, page = 1, limit = 20 }) {
  const query = { organization: organizationId };
  if (serviceId) {
    query.service = serviceId;
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const [audits, total] = await Promise.all([
    Audit.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('service', 'name slug environment owner ownerTeam status')
      .populate('triggeredBy', 'name email')
      .populate('findings', 'title severity status category recommendedAction')
      .lean(),
    Audit.countDocuments(query),
  ]);

  return {
    audits,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

async function getAuditById({ auditId, organizationId }) {
  const audit = await Audit.findById(auditId)
    .populate('service', 'name slug description environment owner ownerTeam technology repositoryUrl healthCheckUrl runbookUrl alertContact status')
    .populate('organization', 'name description')
    .populate('triggeredBy', 'name email')
    .populate('findings')
    .lean();

  if (!audit) {
    throw new AppError('Audit record not found.', 404);
  }

  assertOrganizationAccess(
    audit.organization?._id || audit.organization,
    organizationId
  );

  return audit;
}

module.exports = {
  runServiceAudit,
  runAuditForServiceId,
  listAudits,
  getAuditById,
};
