const asyncHandler = require('../utils/asyncHandler');
const {
  getFindingById,
  listFindings,
  updateFindingStatus,
} = require('../services/findingService');

const getFindings = asyncHandler(async (req, res) => {
  const { severity, status, serviceId, q, page, limit } = req.query;
  const result = await listFindings({
    organizationId: req.organizationId,
    severity,
    status,
    serviceId,
    q,
    page,
    limit,
  });

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

const getFindingDetails = asyncHandler(async (req, res) => {
  const finding = await getFindingById({
    findingId: req.params.id,
    organizationId: req.organizationId,
  });

  res.status(200).json({
    status: 'success',
    finding,
  });
});

const changeFindingStatus = asyncHandler(async (req, res) => {
  const finding = await updateFindingStatus({
    findingId: req.params.id,
    status: req.body.status,
    organizationId: req.organizationId,
  });

  res.status(200).json({
    status: 'success',
    finding,
  });
});

module.exports = {
  getFindings,
  getFindingDetails,
  changeFindingStatus,
};
