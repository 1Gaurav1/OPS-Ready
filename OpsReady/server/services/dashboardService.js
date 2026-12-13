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
      .limit(12)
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

  const envStats = {
    production: { count: 0, scoreSum: 0, scoredCount: 0 },
    staging: { count: 0, scoreSum: 0, scoredCount: 0 },
    development: { count: 0, scoreSum: 0, scoredCount: 0 },
  };

  let scoredServicesCount = 0;
  let scoreAccumulator = 0;
  const enrichedServices = [];

  for (const service of services) {
    const latest = latestByServiceId.get(String(service._id)) || null;

    if (service.environment in envStats) {
      envStats[service.environment].count += 1;
      if (latest) {
        envStats[service.environment].scoreSum += latest.score;
        envStats[service.environment].scoredCount += 1;
      }
    }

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
      {
        name: 'Production',
        key: 'production',
        count: envStats.production.count,
        avgScore:
          envStats.production.scoredCount > 0
            ? Math.round(envStats.production.scoreSum / envStats.production.scoredCount)
            : 0,
      },
      {
        name: 'Staging',
        key: 'staging',
        count: envStats.staging.count,
        avgScore:
          envStats.staging.scoredCount > 0
            ? Math.round(envStats.staging.scoreSum / envStats.staging.scoredCount)
            : 0,
      },
      {
        name: 'Development',
        key: 'development',
        count: envStats.development.count,
        avgScore:
          envStats.development.scoredCount > 0
            ? Math.round(envStats.development.scoreSum / envStats.development.scoredCount)
            : 0,
      },
    ],
    scoreTrend: [...recentAudits].reverse().map((audit, index) => ({
      id: String(audit._id),
      index: index + 1,
      serviceName: audit.service?.name || 'Service',
      score: audit.score,
      classification: audit.classification,
      createdAt: audit.createdAt,
    })),
    servicesRequiringAttention,
    recentAudits: recentAudits.slice(0, 6),
    recentFindings,
  };
}

module.exports = {
  getDashboardSummary,
};
