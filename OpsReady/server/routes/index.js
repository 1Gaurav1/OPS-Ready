const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const serviceRoutes = require('./serviceRoutes');
const findingRoutes = require('./findingRoutes');
const auditRoutes = require('./auditRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const githubRoutes = require('./githubRoutes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/services', serviceRoutes);
router.use('/findings', findingRoutes);
router.use('/audits', auditRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/github', githubRoutes);

module.exports = router;
