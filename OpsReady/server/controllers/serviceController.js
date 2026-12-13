const asyncHandler = require('../utils/asyncHandler');
const { runAuditForServiceId } = require('../services/auditService');
const {
  createService,
  deleteService,
  getServiceDetails,
  listServices,
  updateService,
} = require('../services/serviceService');

const getServices = asyncHandler(async (req, res) => {
  const { q, environment, status, readiness, page, limit } = req.query;
  const result = await listServices({
    organizationId: req.organizationId,
    q,
    environment,
    status,
    readiness,
    page,
    limit,
  });

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

const getServiceById = asyncHandler(async (req, res) => {
  const details = await getServiceDetails({
    serviceId: req.params.id,
    organizationId: req.organizationId,
  });

  res.status(200).json({
    status: 'success',
    ...details,
  });
});

const createNewService = asyncHandler(async (req, res) => {
  const result = await createService({
    payload: req.body,
    organizationId: req.organizationId,
    userId: req.user._id,
  });

  res.status(201).json({
    status: 'success',
    ...result,
  });
});

const updateExistingService = asyncHandler(async (req, res) => {
  const result = await updateService({
    serviceId: req.params.id,
    payload: req.body,
    organizationId: req.organizationId,
    userId: req.user._id,
  });

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

const removeService = asyncHandler(async (req, res) => {
  const deleted = await deleteService({
    serviceId: req.params.id,
    organizationId: req.organizationId,
  });

  res.status(200).json({
    status: 'success',
    message: `Service "${deleted.name}" deleted.`,
    deleted,
  });
});

const triggerServiceAudit = asyncHandler(async (req, res) => {
  const result = await runAuditForServiceId({
    serviceId: req.params.id,
    organizationId: req.organizationId,
    userId: req.user._id,
  });

  res.status(201).json({
    status: 'success',
    ...result,
  });
});

module.exports = {
  getServices,
  getServiceById,
  createNewService,
  updateExistingService,
  removeService,
  triggerServiceAudit,
};
