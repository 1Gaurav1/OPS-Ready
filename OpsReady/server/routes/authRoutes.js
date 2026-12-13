const express = require('express');
const {
  getCurrentUser,
  login,
  logout,
  register,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authRateLimiter } = require('../middleware/rateLimitMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { loginValidator, registerValidator } = require('../validators/authValidator');

const router = express.Router();

router.post('/register', authRateLimiter, registerValidator, validateRequest, register);
router.post('/login', authRateLimiter, loginValidator, validateRequest, login);
router.post('/logout', logout);
router.get('/me', protect, getCurrentUser);

module.exports = router;
