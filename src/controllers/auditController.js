const asyncHandler = require('../utils/asyncHandler');
const auditService = require('../services/auditService');

const list = asyncHandler(async (req, res) => {
  const result = await auditService.listAuditLogs(req.query);
  res.json({ success: true, data: result.items, meta: result.meta });
});

module.exports = { list };
