const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function extractToken(req) {
  if (req.cookies && req.cookies[env.cookieName]) {
    return req.cookies[env.cookieName];
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(decoded.sub).populate('organization');

  if (!user || !user.organization) {
    throw new AppError('User account or organization no longer exists.', 401);
  }

  req.user = user;
  req.organizationId = String(user.organization._id);
  next();
});

function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', 403)
      );
    }
    return next();
  };
}

function assertOrganizationAccess(resourceOrganizationId, userOrganizationId) {
  if (String(resourceOrganizationId) !== String(userOrganizationId)) {
    throw new AppError(
      'Forbidden: you cannot access resources belonging to another organization.',
      403
    );
  }
}

module.exports = {
  protect,
  authorizeRoles,
  assertOrganizationAccess,
};
