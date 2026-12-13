import { useCallback, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Printer,
  XCircle,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
} from '../components/common';
import { useAsyncData } from '../hooks/useAsyncData';
import { getErrorMessage } from '../services/api';
import {
  downloadAuditPdf,
  fetchAuditReport,
  fetchAudits,
} from '../services/auditService';
import { fetchServices } from '../services/serviceRegistryService';
import { formatDate } from '../utils/formatters';
import {
  getReadinessVariant,
  getScoreTextClass,
  getSeverityVariant,
} from '../utils/readiness';

export function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [serviceFilter, setServiceFilter] = useState('all');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const listFetcher = useCallback(
    () =>
      Promise.all([
        fetchAudits({
          serviceId: serviceFilter !== 'all' ? serviceFilter : undefined,
          limit: 50,
        }),
        fetchServices({ limit: 100 }),
      ]),
    [serviceFilter]
  );

  const {
    data: listData,
    loading: loadingList,
    error: listError,
    reload: loadAudits,
  } = useAsyncData(listFetcher, 'Failed to load completed audits.');

  const audits = listData?.[0]?.audits || [];
  const services = listData?.[1]?.services || [];
  const selectedAuditId = searchParams.get('auditId') || audits[0]?._id || '';

  const reportFetcher = useCallback(
    () => fetchAuditReport(selectedAuditId),
    [selectedAuditId]
  );

  const {
    data: reportData,
    loading: loadingReport,
    error: reportError,
  } = useAsyncData(
    reportFetcher,
    'Unable to load selected report.',
    Boolean(selectedAuditId)
  );

  const report = selectedAuditId ? reportData?.report || null : null;
  const error = listError || reportError || pdfError;

  async function handleDownloadPdf() {
    if (!report) return;
    setDownloadingPdf(true);
    setPdfError('');
    try {
      const safeName = (report.service?.name || 'service')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      await downloadAuditPdf(report.auditId, `opsready-${safeName}-report.pdf`);
    } catch (err) {
      setPdfError(getErrorMessage(err, 'Failed to download PDF report.'));
    } finally {
      setDownloadingPdf(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Readiness Reports"
        description="Inspect service-wise audit reports, print summaries, or download official PDF reports."
        actions={
          report ? (
            <div className="flex items-center gap-2 print:hidden">
              <Button
                variant="secondary"
                icon={Printer}
                onClick={() => window.print()}
              >
                Print View
              </Button>
              <Button
                icon={Download}
                loading={downloadingPdf}
                onClick={handleDownloadPdf}
              >
                {downloadingPdf ? 'Generating PDF...' : 'Download PDF'}
              </Button>
            </div>
          ) : null
        }
      />

      {error ? <ErrorState message={error} onRetry={loadAudits} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Audit selector sidebar */}
        <Card className="lg:col-span-4 space-y-4 print:hidden">
          <Select
            label="Filter by Service"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Services' },
              ...services.map((svc) => ({
                value: svc._id,
                label: `${svc.name} (${svc.environment})`,
              })),
            ]}
          />

          {loadingList ? (
            <div className="space-y-2">
              {[1, 2, 3].map((idx) => (
                <Skeleton key={idx} className="h-14 w-full" />
              ))}
            </div>
          ) : audits.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No completed audits"
              description="Run an audit on a registered service to generate readiness reports."
            />
          ) : (
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {audits.map((audit) => {
                const isSelected = selectedAuditId === audit._id;
                return (
                  <button
                    key={audit._id}
                    type="button"
                    onClick={() => setSearchParams({ auditId: audit._id })}
                    className={`w-full rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {audit.service?.name || 'Service'}
                      </span>
                      <span
                        className={`text-xs font-bold ${getScoreTextClass(
                          audit.score
                        )}`}
                      >
                        {audit.score}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {formatDate(audit.createdAt)} · {audit.classification}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Printable / Structured Report Pane */}
        <div className="lg:col-span-8">
          {loadingReport ? (
            <Card className="space-y-4">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-48 w-full" />
            </Card>
          ) : !report ? (
            <EmptyState
              icon={FileText}
              title="Select an audit to preview its report"
              description="Choose a completed audit from the list on the left to view check breakdowns, findings, and export to PDF."
            />
          ) : (
            <Card className="space-y-6">
              <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                    {report.applicationName}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold text-slate-900">
                    {report.service.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Organization: {report.organizationName} · Environment:{' '}
                    <span className="capitalize">{report.service.environment}</span> ·
                    Owner: {report.service.owner}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Audit Date: {formatDate(report.auditDate)} · Triggered by{' '}
                    {report.triggeredBy}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
                  <p className="text-[11px] font-medium uppercase text-slate-500">
                    Readiness Score
                  </p>
                  <p
                    className={`mt-0.5 text-2xl font-bold ${getScoreTextClass(
                      report.score
                    )}`}
                  >
                    {report.score} / 100
                  </p>
                  <StatusBadge
                    className="mt-1"
                    variant={getReadinessVariant(report.classification)}
                  >
                    {report.classification}
                  </StatusBadge>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Individual Check Results ({report.passedChecks}/{report.totalChecks}{' '}
                  passed)
                </h3>
                <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {report.checkResults.map((check) => (
                    <div
                      key={check.key}
                      className="flex items-start justify-between gap-4 px-4 py-3"
                    >
                      <div className="flex items-start gap-2.5">
                        {check.passed ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        )}
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {check.label}
                          </p>
                          <p className="text-xs text-slate-500">{check.reason}</p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-slate-700">
                        {check.pointsEarned}/{check.maxPoints}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Identified Findings &amp; Recommended Actions (
                  {report.findings.length})
                </h3>
                {report.findings.length === 0 ? (
                  <p className="mt-2 text-xs text-emerald-700">
                    No active findings were identified in this audit.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {report.findings.map((finding) => (
                      <div
                        key={finding.id}
                        className="rounded-lg border border-slate-200 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {finding.title}
                          </span>
                          <StatusBadge
                            variant={getSeverityVariant(finding.severity)}
                          >
                            <span className="capitalize">{finding.severity}</span>
                          </StatusBadge>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {finding.description}
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-indigo-700">
                          Recommended Action: {finding.recommendedAction}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
