const mongoose = require('mongoose');
const { Audit, Finding, Service } = require('../models');

async function getDashboardSummary({ organizationId, days }) {
  const orgObjectId = new mongoose.Types.ObjectId(organizationId);
  const dateFilter = {};

  if (days && Number(days) > 0) {
    const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000);
    dateFilter.createdAt = { $gte: since };
  }

  const [
    services,
    latestAuditsPerService,
    findingsSummary,
    recentAudits,
    recentFindings,
    totalAudits,
  ] = await Promise.all([
    Service.find({ organization: orgObjectId })
      .select('name slug environment owner ownerTeam status updatedAt')
      .lean(),
    Audit.aggregate([
      { $match: { organization: orgObjectId } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$service',
          score: { $first: '$score' },
          classification: { $first: '$classification' },
          passedChecks: { $first: '$passedChecks' },
          totalChecks: { $first: '$totalChecks' },
          createdAt: { $first: '$createdAt' },
        },
      },
    ]),
    Finding.aggregate([
      { $match: { organization: orgObjectId, ...dateFilter } },
      {
        $group: {
          _id: { status: '$status', severity: '$severity' },
          count: { $sum: 1 },
        },
      },
    ]),
    Audit.find({ organization: orgObjectId, ...dateFilter })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('service', 'name environment owner ownerTeam')
      .populate('triggeredBy', 'name')
      .lean(),
    Finding.find({
      organization: orgObjectId,
      status: { $in: ['open', 'in_progress'] },
      ...dateFilter,
    })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('service', 'name environment')
      .lean(),
    Audit.countDocuments({ organization: orgObjectId, ...dateFilter }),
  ]);

  const latestByServiceId = new Map(
    latestAuditsPerService.map((entry) => [String(entry._id), entry])
  );

  const readinessCounts = {
    Excellent: 0,
    Good: 0,
    'Needs Attention': 0,
    Critical: 0,
    Unaudited: 0,
  };

  const envCounts = {
    production: 0,
    staging: 0,
    development: 0,
  };

  let scoredServicesCount = 0;
  let scoreAccumulator = 0;
  const enrichedServices = [];

  for (const service of services) {
    if (service.environment in envCounts) {
      envCounts[service.environment] += 1;
    }

    const latest = latestByServiceId.get(String(service._id)) || null;
    if (latest) {
      scoredServicesCount += 1;
      scoreAccumulator += latest.score;
      if (latest.classification in readinessCounts) {
        readinessCounts[latest.classification] += 1;
      }
    } else {
      readinessCounts.Unaudited += 1;
    }

    enrichedServices.push({
      id: String(service._id),
      name: service.name,
      environment: service.environment,
      owner: service.owner || service.ownerTeam || 'Unassigned',
      score: latest ? latest.score : null,
      classification: latest ? latest.classification : 'Unaudited',
      lastAuditedAt: latest ? latest.createdAt : null,
    });
  }

  let criticalFindings = 0;
  let resolvedFindings = 0;
  let openFindings = 0;

  for (const row of findingsSummary) {
    const { status, severity } = row._id;
    if (status === 'resolved') {
      resolvedFindings += row.count;
    } else {
      openFindings += row.count;
      if (severity === 'critical') {
        criticalFindings += row.count;
      }
    }
  }

  const servicesRequiringAttention = enrichedServices
    .filter((svc) => svc.score === null || svc.score < 75)
    .sort((a, b) => (a.score ?? -1) - (b.score ?? -1))
    .slice(0, 5);

  return {
    stats: {
      totalServices: services.length,
      averageReadinessScore:
        scoredServicesCount > 0
          ? Math.round(scoreAccumulator / scoredServicesCount)
          : 0,
      criticalFindings,
      resolvedFindings,
      openFindings,
      totalAudits,
    },
    readinessDistribution: Object.entries(readinessCounts).map(([name, count]) => ({
      name,
      count,
    })),
    servicesByEnvironment: [
      { name: 'Production', key: 'production', count: envCounts.production },
      { name: 'Staging', key: 'staging', count: envCounts.staging },
      { name: 'Development', key: 'development', count: envCounts.development },
    ],
    servicesRequiringAttention,
    recentAudits,
    recentFindings,
  };
}

module.exports = {
  getDashboardSummary,
};
