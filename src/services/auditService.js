const auditRepo = require('../repositories/auditRepository');

async function listAuditLogs(filters) {
  return auditRepo.listLogs(filters);
}

module.exports = {
  listAuditLogs,
};
