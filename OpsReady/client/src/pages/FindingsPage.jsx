import { useCallback, useState } from 'react';
import { AlertOctagon, CheckCircle2, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
} from '../components/common';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDebounce } from '../hooks/useDebounce';
import { getErrorMessage } from '../services/api';
import { fetchFindings, updateFindingStatus } from '../services/findingService';
import { formatDate } from '../utils/formatters';
import {
  formatFindingStatusLabel,
  getFindingStatusVariant,
  getSeverityVariant,
} from '../utils/readiness';

const SEVERITY_OPTIONS = [
  { value: 'all', label: 'All Severities' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
];

export function FindingsPage() {
  const [updatingId, setUpdatingId] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);
  const [severity, setSeverity] = useState('all');
  const [status, setStatus] = useState('all');
  const [selectedFinding, setSelectedFinding] = useState(null);

  const fetcher = useCallback(
    () =>
      fetchFindings({
        q: debouncedSearch || undefined,
        severity: severity !== 'all' ? severity : undefined,
        status: status !== 'all' ? status : undefined,
        limit: 50,
      }),
    [debouncedSearch, severity, status]
  );

  const {
    data,
    loading,
    error,
    setError,
    reload: loadFindings,
  } = useAsyncData(fetcher, 'Failed to load findings.');

  const findings = data?.findings || [];
  const counts = data?.counts || { open: 0, in_progress: 0, resolved: 0 };

  async function handleStatusChange(findingId, nextStatus) {
    setUpdatingId(findingId);
    try {
      const data = await updateFindingStatus(findingId, nextStatus);
      if (selectedFinding?._id === findingId) {
        setSelectedFinding(data.finding);
      }
      await loadFindings();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update finding status.'));
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Findings"
        description="Operational readiness gaps identified across registered services."
        badge={
          <StatusBadge variant={counts.open > 0 ? 'warning' : 'success'}>
            {counts.open} open
          </StatusBadge>
        }
      />

      {/* Summary Counts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium text-slate-500">Open Findings</p>
          <p className="mt-1.5 text-2xl font-semibold text-amber-600">{counts.open}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-slate-500">In Progress</p>
          <p className="mt-1.5 text-2xl font-semibold text-indigo-600">
            {counts.in_progress}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-slate-500">Resolved</p>
          <p className="mt-1.5 text-2xl font-semibold text-emerald-600">
            {counts.resolved}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <Card padding={false} className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <Input
              icon={Search}
              placeholder="Search findings by title, category, or remediation..."
              aria-label="Search findings"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by severity"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              options={SEVERITY_OPTIONS}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={STATUS_OPTIONS}
            />
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="space-y-3">
          {[1, 2, 3, 4].map((idx) => (
            <Skeleton key={idx} className="h-14 w-full" />
          ))}
        </Card>
      ) : error ? (
        <ErrorState message={error} onRetry={loadFindings} />
      ) : findings.length === 0 ? (
        <EmptyState
          icon={counts.resolved > 0 ? CheckCircle2 : AlertOctagon}
          title="No findings match your filters"
          description="Findings are created automatically when a readiness audit detects missing operational standards."
        />
      ) : (
        <Card padding={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Finding</th>
                  <th className="px-4 py-3.5">Service</th>
                  <th className="px-4 py-3.5">Severity</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Detected</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {findings.map((finding) => (
                  <tr key={finding._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 max-w-md">
                      <button
                        type="button"
                        onClick={() => setSelectedFinding(finding)}
                        className="text-left font-semibold text-slate-900 hover:text-indigo-600 cursor-pointer"
                      >
                        {finding.title}
                      </button>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {finding.recommendedAction}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {finding.service ? (
                        <Link
                          to={`/services/${finding.service._id}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          {finding.service.name}
                        </Link>
                      ) : (
                        <span className="text-slate-400">Unknown</span>
                      )}
                      {finding.service?.environment ? (
                        <p className="capitalize text-slate-400">
                          {finding.service.environment}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge variant={getSeverityVariant(finding.severity)}>
                        <span className="capitalize">{finding.severity}</span>
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge variant={getFindingStatusVariant(finding.status)}>
                        {formatFindingStatusLabel(finding.status)}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDate(finding.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {finding.status === 'open' ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={updatingId === finding._id}
                            onClick={() =>
                              handleStatusChange(finding._id, 'in_progress')
                            }
                          >
                            Start
                          </Button>
                        ) : null}
                        {finding.status !== 'resolved' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            loading={updatingId === finding._id}
                            onClick={() => handleStatusChange(finding._id, 'resolved')}
                          >
                            Resolve
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            loading={updatingId === finding._id}
                            onClick={() => handleStatusChange(finding._id, 'open')}
                          >
                            Reopen
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Finding Details Modal */}
      <Modal
        open={Boolean(selectedFinding)}
        onClose={() => setSelectedFinding(null)}
        title={selectedFinding?.title || 'Finding Details'}
        description={
          selectedFinding?.service
            ? `${selectedFinding.service.name} (${selectedFinding.service.environment})`
            : ''
        }
        size="md"
        footer={
          selectedFinding ? (
            <>
              {selectedFinding.status !== 'in_progress' &&
              selectedFinding.status !== 'resolved' ? (
                <Button
                  variant="secondary"
                  loading={updatingId === selectedFinding._id}
                  onClick={() =>
                    handleStatusChange(selectedFinding._id, 'in_progress')
                  }
                >
                  Mark In Progress
                </Button>
              ) : null}
              {selectedFinding.status !== 'resolved' ? (
                <Button
                  loading={updatingId === selectedFinding._id}
                  onClick={() => handleStatusChange(selectedFinding._id, 'resolved')}
                >
                  Mark Resolved
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {selectedFinding ? (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge variant={getSeverityVariant(selectedFinding.severity)}>
                Severity: <span className="capitalize">{selectedFinding.severity}</span>
              </StatusBadge>
              <StatusBadge variant={getFindingStatusVariant(selectedFinding.status)}>
                {formatFindingStatusLabel(selectedFinding.status)}
              </StatusBadge>
              <StatusBadge variant="neutral">
                Category: {selectedFinding.category.replace('_', ' ')}
              </StatusBadge>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Issue Description
              </p>
              <p className="mt-1 text-slate-700">{selectedFinding.description}</p>
            </div>

            <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Recommended Action
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-800">
                {selectedFinding.recommendedAction}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
