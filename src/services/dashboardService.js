const dashboardRepo = require('../repositories/dashboardRepository');

async function getDashboardSummary() {
  return dashboardRepo.getSummary();
}

module.exports = {
  getDashboardSummary,
};
