const mongoose = require('mongoose');
const { Finding } = require('../models');
const { assertOrganizationAccess } = require('../middleware/authMiddleware');
const AppError = require('../utils/AppError');

async function listFindings({
  organizationId,
  severity = '',
  status = '',
  serviceId = '',
  q = '',
  page = 1,
  limit = 20,
}) {
  const filter = { organization: organizationId };

  if (severity && severity !== 'all') {
    filter.severity = severity;
  }

  if (status && status !== 'all') {
    filter.status = status;
  }

  if (serviceId && mongoose.isObjectIdOrHexString(serviceId)) {
    filter.service = serviceId;
  }

  if (q && q.trim()) {
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { recommendedAction: regex },
      { category: regex },
    ];
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;
  const orgObjectId = new mongoose.Types.ObjectId(organizationId);

  const [findings, total, statusCounts] = await Promise.all([
    Finding.find(filter)
      .sort({ status: 1, createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('service', 'name slug environment owner ownerTeam')
      .lean(),
    Finding.countDocuments(filter),
    Finding.aggregate([
      { $match: { organization: orgObjectId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const counts = { open: 0, in_progress: 0, resolved: 0 };
  for (const row of statusCounts) {
    if (row._id in counts) {
      counts[row._id] = row.count;
    }
  }

  return {
    findings,
    counts,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

async function getFindingById({ findingId, organizationId }) {
  const finding = await Finding.findById(findingId)
    .populate('service', 'name slug environment owner ownerTeam technology healthCheckUrl runbookUrl')
    .lean();

  if (!finding) {
    throw new AppError('Finding not found.', 404);
  }

  assertOrganizationAccess(finding.organization, organizationId);
  return finding;
}

async function updateFindingStatus({ findingId, status, organizationId }) {
  const finding = await Finding.findById(findingId);
  if (!finding) {
    throw new AppError('Finding not found.', 404);
  }

  assertOrganizationAccess(finding.organization, organizationId);
  finding.status = status;
  await finding.save();

  return Finding.findById(finding._id)
    .populate('service', 'name slug environment owner ownerTeam')
    .lean();
}

module.exports = {
  listFindings,
  getFindingById,
  updateFindingStatus,
};
