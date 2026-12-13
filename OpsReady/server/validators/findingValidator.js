const { body } = require('express-validator');

const FINDING_STATUSES = ['open', 'in_progress', 'resolved'];

const updateFindingStatusValidator = [
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Finding status is required.')
    .isIn(FINDING_STATUSES)
    .withMessage(`Status must be one of: ${FINDING_STATUSES.join(', ')}.`),
];

module.exports = {
  updateFindingStatusValidator,
};
