import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const AppError = require('../utils/AppError');
const validateObjectId = require('../middleware/validateObjectId');
const csrfOriginMiddleware = require('../middleware/csrfOriginMiddleware');
const { errorHandler } = require('../middleware/errorMiddleware');
const env = require('../config/env');

describe('request validation and centralized errors', () => {
  it('rejects unsafe requests from an untrusted browser origin', () => {
    let receivedError;

    csrfOriginMiddleware(
      {
        method: 'POST',
        get: (name) =>
          name === 'origin' ? 'https://attacker.example' : undefined,
      },
      {},
      (error) => {
        receivedError = error;
      }
    );

    expect(receivedError).toBeInstanceOf(AppError);
    expect(receivedError.statusCode).toBe(403);
  });

  it('rejects originless unsafe requests unless they use bearer authentication', () => {
    let cookieRequestError;
    csrfOriginMiddleware(
      {
        method: 'POST',
        cookies: { [env.cookieName]: 'session-token' },
        get: () => undefined,
      },
      {},
      (error) => {
        cookieRequestError = error;
      }
    );

    const bearerNext = vi.fn();
    csrfOriginMiddleware(
      {
        method: 'POST',
        cookies: {},
        get: (name) =>
          name === 'authorization' ? 'Bearer api-token' : undefined,
      },
      {},
      bearerNext
    );

    expect(cookieRequestError).toBeInstanceOf(AppError);
    expect(cookieRequestError.statusCode).toBe(403);
    expect(bearerNext).toHaveBeenCalledWith();
  });

  it('allows safe methods and unsafe requests from the configured frontend origin', () => {
    const safeNext = vi.fn();
    csrfOriginMiddleware(
      { method: 'GET', get: () => 'https://attacker.example' },
      {},
      safeNext
    );

    const sameOriginNext = vi.fn();
    csrfOriginMiddleware(
      {
        method: 'POST',
        get: (name) =>
          name === 'origin' ? env.clientUrl : undefined,
      },
      {},
      sameOriginNext
    );

    expect(safeNext).toHaveBeenCalledWith();
    expect(sameOriginNext).toHaveBeenCalledWith();
  });

  it('defaults to production when NODE_ENV is unset', () => {
    const configPath = require.resolve('../config/env');
    const originalNodeEnv = process.env.NODE_ENV;

    try {
      process.env.NODE_ENV = '';
      delete require.cache[configPath];

      expect(require(configPath).nodeEnv).toBe('production');
    } finally {
      if (originalNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = originalNodeEnv;
      }
      delete require.cache[configPath];
      require(configPath);
    }
  });

  it('accepts a valid MongoDB ObjectId path parameter', () => {
    let receivedError;
    const middleware = validateObjectId('serviceId');

    middleware(
      { params: { serviceId: '65f000000000000000000001' } },
      {},
      (error) => {
        receivedError = error;
      }
    );

    expect(receivedError).toBeUndefined();
  });

  it.each(['not-an-id', '123456789012', undefined])(
    'rejects malformed ObjectId values before route execution (%s)',
    (value) => {
      let receivedError;
      const middleware = validateObjectId();

      middleware({ params: { id: value } }, {}, (error) => {
        receivedError = error;
      });

      expect(receivedError).toBeInstanceOf(AppError);
      expect(receivedError.statusCode).toBe(400);
    }
  );

  it('does not expose internal server errors in production responses', () => {
    const originalNodeEnv = env.nodeEnv;
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    env.nodeEnv = 'production';
    try {
      errorHandler(new Error('database connection string leaked'), {}, response, () => {});

      expect(response.status).toHaveBeenCalledWith(500);
      expect(response.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Internal server error',
      });
    } finally {
      env.nodeEnv = originalNodeEnv;
      consoleError.mockRestore();
    }
  });
});
