import { useCallback, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Play,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
} from '../components/common';
import { useAsyncData } from '../hooks/useAsyncData';
import { getErrorMessage } from '../services/api';
import { fetchAudits } from '../services/auditService';
import { fetchServices, runServiceAudit } from '../services/serviceRegistryService';
import { formatDate } from '../utils/formatters';
import { getReadinessVariant, getScoreTextClass } from '../utils/readiness';

export function AuditsPage() {
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [filterServiceId, setFilterServiceId] = useState('all');

  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState('');
  const [inspectingAudit, setInspectingAudit] = useState(null);

  const fetcher = useCallback(
    () =>
      Promise.all([
        fetchAudits({
          serviceId: filterServiceId !== 'all' ? filterServiceId : undefined,
          limit: 40,
        }),
        fetchServices({ limit: 100 }),
      ]),
    [filterServiceId]
  );

  const {
    data,
    loading,
    error,
    setError,
    reload: loadData,
  } = useAsyncData(fetcher, 'Failed to load readiness audits.');

  const audits = data?.[0]?.audits || [];
  const services = data?.[1]?.services || [];
  const effectiveServiceId = selectedServiceId || services[0]?._id || '';

  async function handleRunAudit() {
    if (!effectiveServiceId) return;
    setRunning(true);
    setNotice('');
    setError('');
    try {
      const res = await runServiceAudit(effectiveServiceId);
      setNotice(
        `Audit completed for ${res.audit.service?.name}: ${res.audit.score}/100 (${res.audit.classification}).`
      );
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to run audit.'));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Readiness Audits"
        description="Deterministic 100-point operational readiness assessments and historical snapshots."
        badge={<StatusBadge variant="info">{audits.length} audits</StatusBadge>}
      />

      {notice ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          {notice}
        </div>
      ) : null}

      {/* Run Audit Control + Filter */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Select
              label="Run Audit on Service"
              value={effectiveServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              disabled={services.length === 0}
              options={
                services.length === 0
                  ? [{ value: '', label: 'No services registered yet' }]
                  : services.map((svc) => ({
                      value: svc._id,
                      label: `${svc.name} (${svc.environment})`,
                    }))
              }
            />
          </div>
          <Button
            icon={Play}
            loading={running}
            disabled={!effectiveServiceId}
            onClick={handleRunAudit}
          >
            {running ? 'Evaluating...' : 'Run Readiness Audit'}
          </Button>
        </Card>

        <Card className="lg:col-span-4 flex items-end">
          <Select
            label="Filter History by Service"
            value={filterServiceId}
            onChange={(e) => setFilterServiceId(e.target.value)}
            options={[
              { value: 'all', label: 'All Services' },
              ...services.map((svc) => ({
                value: svc._id,
                label: `${svc.name} (${svc.environment})`,
              })),
            ]}
          />
        </Card>
      </div>

      {loading ? (
        <Card className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <Skeleton key={idx} className="h-14 w-full" />
          ))}
        </Card>
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : audits.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No readiness audits recorded"
          description={
            services.length === 0
              ? 'Register a service in the Service Registry first to begin running readiness audits.'
              : 'Select a service above and click Run Readiness Audit.'
          }
          action={
            services.length === 0 ? (
              <Link to="/services/new">
                <Button>Add First Service</Button>
              </Link>
            ) : null
          }
        />
      ) : (
        <Card padding={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Service</th>
                  <th className="px-4 py-3.5">Score</th>
                  <th className="px-4 py-3.5">Classification</th>
                  <th className="px-4 py-3.5">Checks Passed</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {audits.map((audit) => (
                  <tr key={audit._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      {audit.service ? (
                        <Link
                          to={`/services/${audit.service._id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {audit.service.name}
                        </Link>
                      ) : (
                        <span className="text-slate-400">Deleted service</span>
                      )}
                      {audit.service?.environment ? (
                        <p className="text-xs capitalize text-slate-500">
                          {audit.service.environment}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-sm font-bold ${getScoreTextClass(audit.score)}`}
                      >
                        {audit.score}/100
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge variant={getReadinessVariant(audit.classification)}>
                        {audit.classification}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {audit.passedChecks} / {audit.totalChecks}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDate(audit.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setInspectingAudit(audit)}
                        >
                          Checks
                        </Button>
                        <Link to={`/reports?auditId=${audit._id}`}>
                          <Button size="sm" variant="ghost" icon={FileText}>
                            Report
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Audit Breakdown Modal */}
      <Modal
        open={Boolean(inspectingAudit)}
        onClose={() => setInspectingAudit(null)}
        title={`Audit Breakdown — ${inspectingAudit?.service?.name || 'Service'}`}
        description={
          inspectingAudit
            ? `Score: ${inspectingAudit.score}/100 (${inspectingAudit.classification}) · ${formatDate(
                inspectingAudit.createdAt
              )}`
            : ''
        }
        size="lg"
      >
        {inspectingAudit ? (
          <div className="divide-y divide-slate-100">
            {(inspectingAudit.checkResults || []).map((check) => (
              <div
                key={check.key}
                className="flex items-start justify-between gap-4 py-3"
              >
                <div className="flex items-start gap-2.5">
                  {check.passed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-900">{check.label}</p>
                    <p className="text-xs text-slate-500">{check.reason}</p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xs font-semibold text-slate-700">
                  {check.pointsEarned}/{check.maxPoints}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
