const express = require('express');
const departmentRoutes = require('./departmentRoutes');
const courseRoutes = require('./courseRoutes');
const studentRoutes = require('./studentRoutes');
const enrollmentRoutes = require('./enrollmentRoutes');
const dashboardController = require('../controllers/dashboardController');
const auditController = require('../controllers/auditController');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

router.get('/dashboard', dashboardController.summary);
router.get('/audit-logs', auditController.list);
router.use('/departments', departmentRoutes);
router.use('/courses', courseRoutes);
router.use('/students', studentRoutes);
router.use('/enrollments', enrollmentRoutes);

module.exports = router;
