const express = require('express');
const {
  createNewService,
  getServiceById,
  getServices,
  removeService,
  triggerServiceAudit,
  updateExistingService,
} = require('../controllers/serviceController');
const { authorizeRoles, protect } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');
const validateRequest = require('../middleware/validateMiddleware');
const {
  createServiceValidator,
  updateServiceValidator,
} = require('../validators/serviceValidator');

const router = express.Router();

router.use(protect);

router.get('/', getServices);
router.post(
  '/',
  authorizeRoles('admin', 'engineer'),
  createServiceValidator,
  validateRequest,
  createNewService
);

router.get('/:id', validateObjectId('id'), getServiceById);
router.put(
  '/:id',
  validateObjectId('id'),
  authorizeRoles('admin', 'engineer'),
  updateServiceValidator,
  validateRequest,
  updateExistingService
);
router.patch(
  '/:id',
  validateObjectId('id'),
  authorizeRoles('admin', 'engineer'),
  updateServiceValidator,
  validateRequest,
  updateExistingService
);
router.delete(
  '/:id',
  validateObjectId('id'),
  authorizeRoles('admin', 'engineer'),
  removeService
);
router.post(
  '/:id/audit',
  validateObjectId('id'),
  authorizeRoles('admin', 'engineer'),
  triggerServiceAudit
);

module.exports = router;
