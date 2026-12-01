const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboardService');

const summary = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getDashboardSummary();
  res.json({ success: true, data });
});

module.exports = { summary };
