import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FindingsPage } from '../pages/FindingsPage';
import * as findingService from '../services/findingService';

vi.mock('../services/findingService', () => ({
  fetchFindings: vi.fn(),
  updateFindingStatus: vi.fn(),
}));

describe('FindingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders findings and updates finding status on Resolve click', async () => {
    const sampleFinding = {
      _id: 'f1',
      title: 'Rollback documentation missing',
      description: 'No rollback procedure documented.',
      category: 'rollback',
      severity: 'critical',
      status: 'open',
      recommendedAction: 'Document rollback procedure.',
      createdAt: '2026-12-12T00:00:00Z',
      service: { _id: 'svc1', name: 'Payments API', environment: 'production' },
    };

    findingService.fetchFindings.mockResolvedValue({
      findings: [sampleFinding],
      counts: { open: 1, in_progress: 0, resolved: 0 },
    });
    findingService.updateFindingStatus.mockResolvedValue({
      finding: { ...sampleFinding, status: 'resolved' },
    });

    render(
      <MemoryRouter>
        <FindingsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Rollback documentation missing')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole('button', { name: /^resolve$/i }));

    await waitFor(() => {
      expect(findingService.updateFindingStatus).toHaveBeenCalledWith(
        'f1',
        'resolved'
      );
    });
  });
});
