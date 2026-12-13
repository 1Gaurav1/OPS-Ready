import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const mongoose = require('mongoose');
const Service = require('../models/Service');

const organizationId = new mongoose.Types.ObjectId();

describe('Service model', () => {
  it('normalizes generated slug, contact email, tags, and defaults status', async () => {
    const service = new Service({
      name: 'Café Payments API',
      organization: organizationId,
      contactEmail: ' OPS@EXAMPLE.COM ',
      tags: [' Payments ', 'CORE'],
    });

    await service.validate();

    expect(service.slug).toBe('cafe-payments-api');
    expect(service.contactEmail).toBe('ops@example.com');
    expect(service.tags).toEqual(['payments', 'core']);
    expect(service.status).toBe('active');
    expect(Service.schema.options.timestamps).toBe(true);
  });

  it('rejects invalid service statuses and malformed slugs', async () => {
    const service = new Service({
      name: 'Payments API',
      slug: 'not a valid slug',
      organization: organizationId,
      status: 'unknown',
    });

    await expect(service.validate()).rejects.toMatchObject({
      name: 'ValidationError',
      errors: {
        slug: expect.any(Object),
        status: expect.any(Object),
      },
    });
  });

  it('defines an organization-scoped unique slug index', () => {
    const slugIndex = Service.schema.indexes().find(
      ([keys, options]) => keys.organization === 1 && keys.slug === 1 && options.unique
    );

    expect(slugIndex).toBeDefined();
    expect(slugIndex[1].partialFilterExpression).toEqual({
      slug: { $type: 'string' },
    });
  });
});
