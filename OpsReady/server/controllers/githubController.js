const { body } = require('express-validator');
const asyncHandler = require('../utils/asyncHandler');
const { inspectGitHubRepository } = require('../services/githubService');

const inspectRepoValidator = [
  body('repositoryUrl')
    .trim()
    .notEmpty()
    .withMessage('Repository URL is required.')
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Repository URL must be a valid HTTP or HTTPS URL.'),
];

const inspectRepo = asyncHandler(async (req, res) => {
  const result = await inspectGitHubRepository(req.body.repositoryUrl);

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

module.exports = {
  inspectRepoValidator,
  inspectRepo,
};
