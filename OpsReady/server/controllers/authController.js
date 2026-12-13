const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { loginUser, registerUser, serializeUser } = require('../services/authService');

function getCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, organizationName } = req.body;
  const { user, token } = await registerUser({
    name,
    email,
    password,
    organizationName,
  });

  res.cookie(env.cookieName, token, getCookieOptions());
  res.status(201).json({
    status: 'success',
    user,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await loginUser({ email, password });

  res.cookie(env.cookieName, token, getCookieOptions());
  res.status(200).json({
    status: 'success',
    user,
  });
});

function logout(_req, res) {
  const { maxAge: _unused, ...clearOptions } = getCookieOptions();
  res.clearCookie(env.cookieName, clearOptions);
  res.status(200).json({
    status: 'success',
    message: 'Signed out successfully.',
  });
}

function getCurrentUser(req, res) {
  res.status(200).json({
    status: 'success',
    user: serializeUser(req.user),
  });
}

module.exports = {
  register,
  login,
  logout,
  getCurrentUser,
};
