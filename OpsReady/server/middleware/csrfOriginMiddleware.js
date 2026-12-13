const AppError = require('../utils/AppError');
const env = require('../config/env');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function csrfOriginMiddleware(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');
  const requestOrigin = originHeader || refererHeader;

  if (!requestOrigin) {
    const hasCookieToken = Boolean(req.cookies?.[env.cookieName]);
    const bearerToken = req.get('authorization') || '';

    if (!hasCookieToken && /^Bearer\s+\S+$/i.test(bearerToken)) {
      return next();
    }

    return next(new AppError('Request origin is required.', 403));
  }

  try {
    const origin = new URL(requestOrigin).origin;
    const allowedOrigin = new URL(env.clientUrl).origin;

    if (origin === allowedOrigin) {
      return next();
    }
  } catch {
    return next(new AppError('Invalid request origin.', 403));
  }

  return next(new AppError('Cross-origin request rejected.', 403));
}

module.exports = csrfOriginMiddleware;
