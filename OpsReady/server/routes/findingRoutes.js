const express = require('express');
const {
  changeFindingStatus,
  getFindingDetails,
  getFindings,
} = require('../controllers/findingController');
const { authorizeRoles, protect } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');
const validateRequest = require('../middleware/validateMiddleware');
const { updateFindingStatusValidator } = require('../validators/findingValidator');

const router = express.Router();

router.use(protect);

router.get('/', getFindings);
router.get('/:id', validateObjectId('id'), getFindingDetails);
router.patch(
  '/:id/status',
  validateObjectId('id'),
  authorizeRoles('admin', 'engineer'),
  updateFindingStatusValidator,
  validateRequest,
  changeFindingStatus
);
router.patch(
  '/:id',
  validateObjectId('id'),
  authorizeRoles('admin', 'engineer'),
  updateFindingStatusValidator,
  validateRequest,
  changeFindingStatus
);

module.exports = router;
