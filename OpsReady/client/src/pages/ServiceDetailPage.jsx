import { useCallback, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  GitBranch,
  Pencil,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  Skeleton,
  StatusBadge,
} from '../components/common';
import { DeleteServiceModal, ServiceForm } from '../components/services';
import { useAsyncData } from '../hooks/useAsyncData';
import { getErrorMessage } from '../services/api';
import { updateFindingStatus } from '../services/findingService';
import { inspectGitHubRepo } from '../services/githubService';
import {
  deleteService,
  fetchServiceDetails,
  runServiceAudit,
  updateService,
} from '../services/serviceRegistryService';
import { formatDate } from '../utils/formatters';
import {
  formatFindingStatusLabel,
  getFindingStatusVariant,
  getReadinessVariant,
  getScoreTextClass,
  getSeverityVariant,
} from '../utils/readiness';

export function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [notice, setNotice] = useState('');

  const [auditing, setAuditing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [githubLoading, setGithubLoading] = useState(false);
  const [githubResult, setGithubResult] = useState(null);
  const [githubError, setGithubError] = useState('');

  const fetcher = useCallback(() => fetchServiceDetails(id), [id]);
  const {
    data: details,
    loading,
    error,
    setError,
    reload: loadDetails,
  } = useAsyncData(fetcher, 'Failed to load service details.');

  async function handleRunAudit() {
    setAuditing(true);
    setNotice('');
    try {
      const result = await runServiceAudit(id);
      setNotice(
        `Readiness audit completed: ${result.audit.score}/100 (${result.audit.classification}).`
      );
      await loadDetails();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to run readiness audit.'));
    } finally {
      setAuditing(false);
    }
  }

  async function handleUpdate(payload) {
    setSavingEdit(true);
    setEditError('');
    try {
      await updateService(id, payload);
      setEditOpen(false);
      setNotice('Service metadata updated.');
      await loadDetails();
    } catch (err) {
      setEditError(getErrorMessage(err, 'Failed to update service.'));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteService(id);
      navigate('/services', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to delete service.'));
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  async function handleFindingStatus(findingId, status) {
    try {
      await updateFindingStatus(findingId, status);
      await loadDetails();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update finding status.'));
    }
  }

  async function handleInspectGitHub() {
    const repoUrl = details?.service?.repositoryUrl;
    if (!repoUrl) return;
    setGithubLoading(true);
    setGithubError('');
    try {
      const data = await inspectGitHubRepo(repoUrl);
      setGithubResult(data);
    } catch (err) {
      setGithubError(getErrorMessage(err, 'Unable to inspect GitHub repository.'));
    } finally {
      setGithubLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-44 lg:col-span-1" />
          <Skeleton className="h-44 lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (error && !details) {
    return <ErrorState message={error} onRetry={loadDetails} />;
  }

  const service = details?.service;
  const audits = details?.audits || [];
  const findings = details?.findings || [];
  const latestAudit = service?.latestAudit || null;
  const isGitHubRepo =
    service?.repositoryUrl && service.repositoryUrl.includes('github.com');

  return (
    <div className="space-y-6">
      <PageHeader
        title={service?.name || 'Service Details'}
        description={
          service?.description ||
          `${service?.environment || 'production'} service registered in OpsReady`
        }
        badge={
          <StatusBadge
            variant={getReadinessVariant(latestAudit?.classification)}
          >
            {latestAudit?.classification || 'Unaudited'}
          </StatusBadge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/services">
              <Button variant="secondary" icon={ArrowLeft} size="sm">
                Registry
              </Button>
            </Link>
            <Button
              variant="secondary"
              icon={Pencil}
              size="sm"
              onClick={() => setEditOpen(true)}
            >
              Edit
            </Button>
            <Button
              icon={ClipboardCheck}
              size="sm"
              loading={auditing}
              onClick={handleRunAudit}
            >
              Run Audit
            </Button>
            <Button
              variant="danger"
              icon={Trash2}
              size="sm"
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </Button>
          </div>
        }
      />

      {notice ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          {notice}
        </div>
      ) : null}

      {error ? <ErrorState message={error} onRetry={loadDetails} /> : null}

      {/* Top Grid: Readiness Score + Operational Metadata */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Latest Readiness Score
            </p>
            <div className="mt-4 flex items-baseline gap-2">
              <span
                className={`text-4xl font-bold tracking-tight ${getScoreTextClass(
                  latestAudit?.score ?? null
                )}`}
              >
                {latestAudit ? latestAudit.score : '—'}
              </span>
              <span className="text-sm font-medium text-slate-400">/ 100</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {latestAudit
                ? `${latestAudit.passedChecks} of ${latestAudit.totalChecks} operational checks passed on ${formatDate(latestAudit.createdAt)}.`
                : 'No readiness audit recorded yet.'}
            </p>
          </div>

          {latestAudit ? (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <Link to={`/reports?auditId=${latestAudit._id}`}>
                <Button variant="secondary" size="sm" icon={FileText} className="w-full">
                  Open Readiness Report
                </Button>
              </Link>
            </div>
          ) : null}
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Service Metadata &amp; Endpoints
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Owner / Team</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {[service?.owner, service?.ownerTeam].filter(Boolean).join(' · ') ||
                  'Unassigned'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Environment &amp; Stack</dt>
              <dd className="mt-0.5 font-medium text-slate-900 capitalize">
                {service?.environment}
                {service?.technology ? ` · ${service.technology}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Health Check Endpoint</dt>
              <dd className="mt-0.5 font-mono text-xs text-slate-800 break-all">
                {service?.healthCheckUrl || 'Not configured'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Alert Escalation</dt>
              <dd className="mt-0.5 font-medium text-slate-800">
                {service?.alertContact || service?.contactEmail || 'Not configured'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Runbook URL</dt>
              <dd className="mt-0.5 text-xs">
                {service?.runbookUrl ? (
                  <a
                    href={service.runbookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline break-all"
                  >
                    {service.runbookUrl}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-slate-400">Missing</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Repository URL</dt>
              <dd className="mt-0.5 text-xs">
                {service?.repositoryUrl ? (
                  <a
                    href={service.repositoryUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline break-all"
                  >
                    {service.repositoryUrl}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-slate-400">Not linked</span>
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <dt className="text-xs text-slate-500">Rollback Instructions</dt>
            <dd className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-700 border border-slate-200/70">
              {service?.rollbackInstructions || 'No rollback instructions documented.'}
            </dd>
          </div>
        </Card>
      </div>

      {/* Deterministic Check Breakdown */}
      <Card>
        <h2 className="text-sm font-semibold text-slate-900">
          Operational Readiness Checklist
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Deterministic 100-point rubric evaluated on the latest audit.
        </p>

        {latestAudit?.checkResults?.length ? (
          <div className="mt-4 divide-y divide-slate-100">
            {latestAudit.checkResults.map((check) => (
              <div
                key={check.key}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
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
                  {check.pointsEarned} / {check.maxPoints} pts
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-xs text-slate-500">Run an audit to inspect individual check results.</p>
        )}
      </Card>

      {/* Optional GitHub Supplementary Evidence */}
      {isGitHubRepo ? (
        <Card>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-semibold text-slate-900">
                  GitHub Repository Evidence (Optional)
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Inspect repository structure via the GitHub API as supplementary evidence.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={githubLoading}
              onClick={handleInspectGitHub}
            >
              Inspect Repository
            </Button>
          </div>

          {githubError ? (
            <p className="mt-3 text-xs font-medium text-red-600">{githubError}</p>
          ) : null}

          {githubResult ? (
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-900">
                  {githubResult.repository.fullName} · default branch:{' '}
                  <span className="font-mono">{githubResult.repository.defaultBranch}</span>
                </p>
                <span className="text-xs text-slate-500">
                  Language: {githubResult.repository.language}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge variant={githubResult.evidence.hasReadme ? 'success' : 'warning'}>
                  README: {githubResult.evidence.hasReadme ? 'Present' : 'Missing'}
                </StatusBadge>
                <StatusBadge
                  variant={githubResult.evidence.hasDockerfile ? 'success' : 'neutral'}
                >
                  Dockerfile: {githubResult.evidence.hasDockerfile ? 'Present' : 'Not found'}
                </StatusBadge>
                <StatusBadge
                  variant={githubResult.evidence.hasGithubActions ? 'success' : 'neutral'}
                >
                  GitHub Actions:{' '}
                  {githubResult.evidence.hasGithubActions
                    ? `${githubResult.evidence.workflowFiles.length} workflow(s)`
                    : 'None'}
                </StatusBadge>
              </div>
              <p className="text-[11px] text-slate-500">{githubResult.disclaimer}</p>
            </div>
          ) : null}
        </Card>
      ) : null}

      {/* Findings & Audit History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Service Findings ({findings.length})
            </h2>
            <Link to="/findings" className="text-xs font-medium text-indigo-600 hover:underline">
              All findings
            </Link>
          </div>

          {findings.length === 0 ? (
            <EmptyState
              className="mt-4 border-slate-200 py-8"
              title="No findings for this service"
              description="All evaluated checks passed."
            />
          ) : (
            <div className="mt-4 space-y-3">
              {findings.map((finding) => (
                <div
                  key={finding._id}
                  className="rounded-lg border border-slate-200 p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {finding.title}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge variant={getSeverityVariant(finding.severity)}>
                        <span className="capitalize">{finding.severity}</span>
                      </StatusBadge>
                      <StatusBadge variant={getFindingStatusVariant(finding.status)}>
                        {formatFindingStatusLabel(finding.status)}
                      </StatusBadge>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">{finding.recommendedAction}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {finding.status !== 'in_progress' && finding.status !== 'resolved' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleFindingStatus(finding._id, 'in_progress')}
                      >
                        Mark In Progress
                      </Button>
                    ) : null}
                    {finding.status !== 'resolved' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleFindingStatus(finding._id, 'resolved')}
                      >
                        Resolve
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-slate-900">
            Audit History ({audits.length})
          </h2>
          {audits.length === 0 ? (
            <EmptyState
              className="mt-4 border-slate-200 py-8"
              title="No audits yet"
              description="Click Run Audit to create the first readiness snapshot."
            />
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {audits.map((audit) => (
                <div
                  key={audit._id}
                  className="flex items-center justify-between py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      Score: {audit.score}/100 · {audit.classification}
                    </p>
                    <p className="text-slate-500">
                      {formatDate(audit.createdAt)} · {audit.passedChecks}/
                      {audit.totalChecks} passed
                    </p>
                  </div>
                  <Link
                    to={`/reports?auditId=${audit._id}`}
                    className="font-medium text-indigo-600 hover:underline"
                  >
                    Report
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Edit Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit ${service?.name || 'Service'}`}
        size="xl"
      >
        {service ? (
          <ServiceForm
            initialData={service}
            onSubmit={handleUpdate}
            onCancel={() => setEditOpen(false)}
            submitting={savingEdit}
            serverError={editError}
            submitLabel="Save Changes"
          />
        ) : null}
      </Modal>

      <DeleteServiceModal
        service={service}
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        deleting={deleting}
      />
    </div>
  );
}
