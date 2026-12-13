const express = require('express');
const { inspectRepo, inspectRepoValidator } = require('../controllers/githubController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);
router.post('/inspect', inspectRepoValidator, validateRequest, inspectRepo);

module.exports = router;
