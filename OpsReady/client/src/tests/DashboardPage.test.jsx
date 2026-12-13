import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../context/authContextInstance';
import { DashboardPage } from '../pages/DashboardPage';
import * as dashboardService from '../services/dashboardService';

vi.mock('../services/dashboardService', () => ({
  fetchDashboardSummary: vi.fn(),
}));

function renderDashboard() {
  return render(
    <MemoryRouter>
      <AuthContext.Provider
        value={{
          user: {
            id: '1',
            name: 'Akash Singh',
            email: 'akash@opsready.dev',
            role: 'admin',
            organization: { id: 'org1', name: 'Frigga Ops' },
          },
          loading: false,
          isAuthenticated: true,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
          refreshUser: vi.fn(),
        }}
      >
        <DashboardPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders statistics from real backend summary data', async () => {
    dashboardService.fetchDashboardSummary.mockResolvedValue({
      stats: {
        totalServices: 4,
        averageReadinessScore: 82,
        criticalFindings: 2,
        resolvedFindings: 5,
        totalAudits: 6,
      },
      readinessDistribution: [
        { name: 'Excellent', count: 1 },
        { name: 'Good', count: 2 },
        { name: 'Needs Attention', count: 1 },
        { name: 'Critical', count: 0 },
        { name: 'Unaudited', count: 0 },
      ],
      servicesByEnvironment: [
        { name: 'Production', key: 'production', count: 3 },
        { name: 'Staging', key: 'staging', count: 1 },
        { name: 'Development', key: 'development', count: 0 },
      ],
      servicesRequiringAttention: [],
      recentAudits: [],
      recentFindings: [],
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getAllByText('82%').length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.getByText('Total Services')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('Critical Findings')).toBeInTheDocument();
    expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(1);
  });

  it('renders empty state when workspace has zero services', async () => {
    dashboardService.fetchDashboardSummary.mockResolvedValue({
      stats: {
        totalServices: 0,
        averageReadinessScore: 0,
        criticalFindings: 0,
        resolvedFindings: 0,
      },
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText(/no services registered yet/i)).toBeInTheDocument();
    });
  });

  it('renders error state when dashboard request fails', async () => {
    dashboardService.fetchDashboardSummary.mockRejectedValue(
      new Error('Network error')
    );

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/network error/i);
    });
  });
});
