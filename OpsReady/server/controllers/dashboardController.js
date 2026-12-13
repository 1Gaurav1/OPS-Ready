const asyncHandler = require('../utils/asyncHandler');
const { getDashboardSummary } = require('../services/dashboardService');

const getDashboard = asyncHandler(async (req, res) => {
  const summary = await getDashboardSummary({
    organizationId: req.organizationId,
    days: req.query.days,
  });

  res.status(200).json({
    status: 'success',
    ...summary,
  });
});

module.exports = {
  getDashboard,
};
