const mongoose = require('mongoose');
const { Audit, Finding, Service } = require('../models');
const { assertOrganizationAccess } = require('../middleware/authMiddleware');
const AppError = require('../utils/AppError');
const { runServiceAudit } = require('./auditService');

const ALLOWED_SERVICE_FIELDS = [
  'name',
  'slug',
  'description',
  'owner',
  'ownerTeam',
  'environment',
  'status',
  'repositoryUrl',
  'documentationUrl',
  'technology',
  'healthCheckUrl',
  'runbookUrl',
  'rollbackInstructions',
  'monitoringConfigured',
  'deploymentPipelineConfigured',
  'alertContact',
  'contactEmail',
  'dependencies',
  'tags',
];

const READINESS_FIELDS = [
  'owner',
  'ownerTeam',
  'monitoringConfigured',
  'healthCheckUrl',
  'runbookUrl',
  'rollbackInstructions',
  'deploymentPipelineConfigured',
  'alertContact',
  'contactEmail',
];

function pickServiceFields(payload) {
  const data = {};
  for (const field of ALLOWED_SERVICE_FIELDS) {
    if (payload[field] !== undefined) {
      data[field] = payload[field];
    }
  }
  if (Array.isArray(data.dependencies)) {
    data.dependencies = data.dependencies
      .map((item) => String(item).trim())
      .filter(Boolean);
  }
  if (Array.isArray(data.tags)) {
    data.tags = data.tags
      .map((item) => String(item).trim().toLowerCase())
      .filter(Boolean);
  }
  return data;
}

async function attachLatestAuditSummary(services, organizationId) {
  if (services.length === 0) return [];

  const serviceIds = services.map((service) => service._id);
  const orgObjectId = new mongoose.Types.ObjectId(organizationId);

  const [latestAudits, findingCounts] = await Promise.all([
    Audit.aggregate([
      {
        $match: {
          organization: orgObjectId,
          service: { $in: serviceIds },
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$service',
          auditId: { $first: '$_id' },
          score: { $first: '$score' },
          classification: { $first: '$classification' },
          passedChecks: { $first: '$passedChecks' },
          totalChecks: { $first: '$totalChecks' },
          createdAt: { $first: '$createdAt' },
        },
      },
    ]),
    Finding.aggregate([
      {
        $match: {
          organization: orgObjectId,
          service: { $in: serviceIds },
          status: { $in: ['open', 'in_progress'] },
        },
      },
      {
        $group: {
          _id: '$service',
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const auditMap = new Map(latestAudits.map((item) => [String(item._id), item]));
  const findingCountMap = new Map(
    findingCounts.map((item) => [String(item._id), item.count])
  );

  return services.map((service) => {
    const latest = auditMap.get(String(service._id)) || null;
    return {
      ...service,
      latestAudit: latest
        ? {
            id: latest.auditId,
            score: latest.score,
            classification: latest.classification,
            passedChecks: latest.passedChecks,
            totalChecks: latest.totalChecks,
            createdAt: latest.createdAt,
          }
        : null,
      openFindingsCount: findingCountMap.get(String(service._id)) || 0,
    };
  });
}

async function listServices({
  organizationId,
  q = '',
  environment = '',
  status = '',
  readiness = '',
  page = 1,
  limit = 20,
}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;
  const filter = { organization: organizationId };

  if (environment && environment !== 'all') {
    filter.environment = environment;
  }

  if (status && status !== 'all') {
    filter.status = status;
  }

  if (q && q.trim()) {
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { name: regex },
      { owner: regex },
      { ownerTeam: regex },
      { technology: regex },
      { description: regex },
    ];
  }

  let pageServices;
  let total;
  if (!readiness || readiness === 'all') {
    const [rawServices, matchingCount] = await Promise.all([
      Service.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Service.countDocuments(filter),
    ]);
    pageServices = await attachLatestAuditSummary(rawServices, organizationId);
    total = matchingCount;
  } else {
    const rawServices = await Service.find(filter)
      .sort({ updatedAt: -1 })
      .lean();
    let enriched = await attachLatestAuditSummary(rawServices, organizationId);

    if (readiness === 'unaudited') {
      enriched = enriched.filter((svc) => !svc.latestAudit);
    } else {
      enriched = enriched.filter(
        (svc) => svc.latestAudit?.classification === readiness
      );
    }

    total = enriched.length;
    pageServices = enriched.slice(skip, skip + safeLimit);
  }

  return {
    services: pageServices,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

async function createService({ payload, organizationId, userId }) {
  const data = pickServiceFields(payload);

  const service = await Service.create({
    ...data,
    organization: organizationId,
    createdBy: userId,
  });

  const auditResult = await runServiceAudit({
    service,
    organizationId,
    userId,
  });

  return {
    service: {
      ...service.toObject(),
      latestAudit: {
        id: auditResult.audit._id,
        score: auditResult.audit.score,
        classification: auditResult.audit.classification,
        passedChecks: auditResult.audit.passedChecks,
        totalChecks: auditResult.audit.totalChecks,
        createdAt: auditResult.audit.createdAt,
      },
      openFindingsCount: auditResult.openFindingsCount,
    },
    audit: auditResult.audit,
  };
}

async function getServiceDetails({ serviceId, organizationId }) {
  const service = await Service.findById(serviceId).lean();
  if (!service) {
    throw new AppError('Service not found.', 404);
  }
  assertOrganizationAccess(service.organization, organizationId);

  const [audits, findings] = await Promise.all([
    Audit.find({ service: service._id, organization: organizationId })
      .sort({ createdAt: -1 })
      .limit(15)
      .populate('triggeredBy', 'name email')
      .lean(),
    Finding.find({ service: service._id, organization: organizationId })
      .sort({ status: 1, createdAt: -1 })
      .lean(),
  ]);

  const latestAudit = audits[0] || null;
  const openFindingsCount = findings.filter(
    (item) => item.status === 'open' || item.status === 'in_progress'
  ).length;

  return {
    service: {
      ...service,
      latestAudit,
      openFindingsCount,
    },
    audits,
    findings,
  };
}

async function updateService({ serviceId, payload, organizationId, userId }) {
  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Service not found.', 404);
  }
  assertOrganizationAccess(service.organization, organizationId);

  const updates = pickServiceFields(payload);
  const shouldRecalculate = READINESS_FIELDS.some(
    (field) =>
      updates[field] !== undefined &&
      JSON.stringify(updates[field]) !== JSON.stringify(service[field])
  );

  Object.assign(service, updates);
  await service.save();

  let auditResult = null;
  if (shouldRecalculate) {
    auditResult = await runServiceAudit({
      service,
      organizationId,
      userId,
    });
  }

  const [latestAudit] = await Audit.find({
    service: service._id,
    organization: organizationId,
  })
    .sort({ createdAt: -1 })
    .limit(1)
    .lean();

  const openFindingsCount = await Finding.countDocuments({
    service: service._id,
    organization: organizationId,
    status: { $in: ['open', 'in_progress'] },
  });

  return {
    service: {
      ...service.toObject(),
      latestAudit: latestAudit || null,
      openFindingsCount,
    },
    recalculated: Boolean(auditResult),
    audit: auditResult ? auditResult.audit : latestAudit || null,
  };
}

async function deleteService({ serviceId, organizationId }) {
  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Service not found.', 404);
  }
  assertOrganizationAccess(service.organization, organizationId);

  await Promise.all([
    Finding.deleteMany({ service: service._id, organization: organizationId }),
    Audit.deleteMany({ service: service._id, organization: organizationId }),
    Service.deleteOne({ _id: service._id }),
  ]);

  return { id: String(service._id), name: service.name };
}

module.exports = {
  listServices,
  createService,
  getServiceDetails,
  updateService,
  deleteService,
};
