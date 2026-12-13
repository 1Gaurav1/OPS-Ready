const asyncHandler = require('../utils/asyncHandler');
const { getAuditById, listAudits } = require('../services/auditService');
const { getRubricDefinition } = require('../services/readinessEngine');
const {
  buildAuditReportPayload,
  generateAuditReportPdfBuffer,
} = require('../services/reportService');

const getAudits = asyncHandler(async (req, res) => {
  const { serviceId, page, limit } = req.query;
  const result = await listAudits({
    organizationId: req.organizationId,
    serviceId,
    page,
    limit,
  });

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

const getRubric = (_req, res) => {
  res.status(200).json({
    status: 'success',
    rubric: getRubricDefinition(),
  });
};

const getAuditDetails = asyncHandler(async (req, res) => {
  const audit = await getAuditById({
    auditId: req.params.id,
    organizationId: req.organizationId,
  });

  res.status(200).json({
    status: 'success',
    audit,
  });
});

const getAuditReport = asyncHandler(async (req, res) => {
  const audit = await getAuditById({
    auditId: req.params.id,
    organizationId: req.organizationId,
  });

  if (req.query.format === 'pdf') {
    const pdfBuffer = await generateAuditReportPdfBuffer(audit);
    const safeSlug = (audit.service?.slug || 'service').replace(/[^a-z0-9-]/gi, '-');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="opsready-audit-${safeSlug}.pdf"`
    );
    return res.status(200).send(pdfBuffer);
  }

  return res.status(200).json({
    status: 'success',
    report: buildAuditReportPayload(audit),
  });
});

module.exports = {
  getAudits,
  getRubric,
  getAuditDetails,
  getAuditReport,
};
