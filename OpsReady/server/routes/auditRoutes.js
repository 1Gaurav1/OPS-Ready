const express = require('express');
const {
  getAuditDetails,
  getAuditReport,
  getAudits,
  getRubric,
} = require('../controllers/auditController');
const { protect } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.use(protect);

router.get('/', getAudits);
router.get('/rubric', getRubric);
router.get('/:id', validateObjectId('id'), getAuditDetails);
router.get('/:id/report', validateObjectId('id'), getAuditReport);

module.exports = router;
