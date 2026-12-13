const { body } = require('express-validator');

const ENVIRONMENTS = ['production', 'staging', 'development'];
const SERVICE_STATUSES = ['active', 'maintenance', 'deprecated', 'archived'];

const optionalHttpUrl = (field, label) =>
  body(field)
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage(`${label} must be a valid HTTP or HTTPS URL.`);

const optionalHealthEndpoint = body('healthCheckUrl')
  .optional({ values: 'falsy' })
  .trim()
  .custom((value) => {
    if (value.startsWith('/')) {
      return value.length > 1 && !/\s/.test(value);
    }
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  })
  .withMessage('Health check URL must be a valid HTTP(S) URL or a path like /health.');

const createServiceValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Service name is required.')
    .isLength({ min: 2, max: 120 })
    .withMessage('Service name must be between 2 and 120 characters.'),
  body('slug')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .withMessage('Service slug must contain only lowercase letters, numbers, and hyphens.'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters.'),
  body('owner')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Owner cannot exceed 120 characters.'),
  body('ownerTeam')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Owner team cannot exceed 120 characters.'),
  body('environment')
    .optional()
    .isIn(ENVIRONMENTS)
    .withMessage(`Environment must be one of: ${ENVIRONMENTS.join(', ')}.`),
  body('status')
    .optional()
    .isIn(SERVICE_STATUSES)
    .withMessage(`Status must be one of: ${SERVICE_STATUSES.join(', ')}.`),
  optionalHttpUrl('repositoryUrl', 'Repository URL'),
  optionalHttpUrl('documentationUrl', 'Documentation URL'),
  optionalHealthEndpoint,
  optionalHttpUrl('runbookUrl', 'Runbook URL'),
  body('technology')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Technology cannot exceed 120 characters.'),
  body('rollbackInstructions')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Rollback instructions cannot exceed 2000 characters.'),
  body('monitoringConfigured')
    .optional()
    .isBoolean()
    .withMessage('monitoringConfigured must be a boolean.'),
  body('deploymentPipelineConfigured')
    .optional()
    .isBoolean()
    .withMessage('deploymentPipelineConfigured must be a boolean.'),
  body('alertContact')
    .optional()
    .trim()
    .isLength({ max: 160 })
    .withMessage('Alert contact cannot exceed 160 characters.'),
  body('contactEmail')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Contact email must be valid.')
    .normalizeEmail(),
  body('dependencies')
    .optional()
    .isArray()
    .withMessage('Dependencies must be an array of service names.'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array of labels.'),
];

const updateServiceValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Service name must be between 2 and 120 characters.'),
  body('slug')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .withMessage('Service slug must contain only lowercase letters, numbers, and hyphens.'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters.'),
  body('owner')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Owner cannot exceed 120 characters.'),
  body('ownerTeam')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Owner team cannot exceed 120 characters.'),
  body('environment')
    .optional()
    .isIn(ENVIRONMENTS)
    .withMessage(`Environment must be one of: ${ENVIRONMENTS.join(', ')}.`),
  body('status')
    .optional()
    .isIn(SERVICE_STATUSES)
    .withMessage(`Status must be one of: ${SERVICE_STATUSES.join(', ')}.`),
  optionalHttpUrl('repositoryUrl', 'Repository URL'),
  optionalHttpUrl('documentationUrl', 'Documentation URL'),
  optionalHealthEndpoint,
  optionalHttpUrl('runbookUrl', 'Runbook URL'),
  body('technology')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Technology cannot exceed 120 characters.'),
  body('rollbackInstructions')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Rollback instructions cannot exceed 2000 characters.'),
  body('monitoringConfigured')
    .optional()
    .isBoolean()
    .withMessage('monitoringConfigured must be a boolean.'),
  body('deploymentPipelineConfigured')
    .optional()
    .isBoolean()
    .withMessage('deploymentPipelineConfigured must be a boolean.'),
  body('alertContact')
    .optional()
    .trim()
    .isLength({ max: 160 })
    .withMessage('Alert contact cannot exceed 160 characters.'),
  body('contactEmail')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Contact email must be valid.')
    .normalizeEmail(),
  body('dependencies')
    .optional()
    .isArray()
    .withMessage('Dependencies must be an array of service names.'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array of labels.'),
];

module.exports = {
  createServiceValidator,
  updateServiceValidator,
};
