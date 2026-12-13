import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServicesPage } from '../pages/ServicesPage';
import * as serviceRegistryService from '../services/serviceRegistryService';

vi.mock('../services/serviceRegistryService', () => ({
  fetchServices: vi.fn(),
  runServiceAudit: vi.fn(),
  updateService: vi.fn(),
  deleteService: vi.fn(),
}));

describe('ServicesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders service table rows with readiness score and environment', async () => {
    serviceRegistryService.fetchServices.mockResolvedValue({
      services: [
        {
          _id: 'svc1',
          name: 'Checkout Gateway',
          owner: 'Checkout Team',
          environment: 'production',
          technology: 'Node.js',
          status: 'active',
          latestAudit: {
            score: 90,
            classification: 'Excellent',
            createdAt: '2026-12-12T00:00:00Z',
          },
        },
      ],
    });

    render(
      <MemoryRouter>
        <ServicesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Checkout Gateway')).toBeInTheDocument();
    });

    expect(screen.getByText('90%')).toBeInTheDocument();
    expect(screen.getByText('Excellent')).toBeInTheDocument();
    expect(screen.getByText('Checkout Team')).toBeInTheDocument();
  });

  it('renders empty state when no services exist', async () => {
    serviceRegistryService.fetchServices.mockResolvedValue({ services: [] });

    render(
      <MemoryRouter>
        <ServicesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/no services registered yet/i)).toBeInTheDocument();
    });
  });
});
