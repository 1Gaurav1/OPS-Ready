import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const AppError = require('../utils/AppError');
const validateObjectId = require('../middleware/validateObjectId');
const { errorHandler } = require('../middleware/errorMiddleware');
const env = require('../config/env');

describe('request validation and centralized errors', () => {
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
