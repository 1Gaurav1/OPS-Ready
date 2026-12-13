import { useCallback, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Plus,
  Server,
  ShieldAlert,
} from 'lucide-react';
import { Link } from 'react-router-dom';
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
import { ReadinessCharts, StatCard } from '../components/dashboard';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { fetchDashboardSummary } from '../services/dashboardService';
import { formatDate } from '../utils/formatters';
import {
  getReadinessVariant,
  getScoreTextClass,
  getSeverityVariant,
} from '../utils/readiness';

const PERIOD_OPTIONS = [
  { value: '', label: 'All Time' },
  { value: '7', label: 'Last 7 Days' },
  { value: '30', label: 'Last 30 Days' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const [days, setDays] = useState('');

  const fetcher = useCallback(
    () => fetchDashboardSummary(days ? { days } : {}),
    [days]
  );

  const {
    data: summary,
    loading,
    error,
    reload: loadDashboard,
  } = useAsyncData(fetcher, 'Failed to load dashboard summary.');

  const stats = summary?.stats || {
    totalServices: 0,
    averageReadinessScore: 0,
    criticalFindings: 0,
    resolvedFindings: 0,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Overview"
        description={`Workspace: ${user?.organization?.name || 'Engineering Workspace'}`}
        actions={
          <div className="flex items-center gap-2.5">
            <div className="w-36">
              <Select
                aria-label="Filter dashboard period"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                options={PERIOD_OPTIONS}
              />
            </div>
            <Link to="/services/new">
              <Button icon={Plus}>Add Service</Button>
            </Link>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <Skeleton key={idx} className="h-28 w-full rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 w-full rounded-xl" />
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadDashboard} />
      ) : stats.totalServices === 0 ? (
        <EmptyState
          icon={Server}
          title="No services registered yet"
          description="Register a service to calculate readiness scores, track operational gaps, and view audit trends."
          action={
            <Link to="/services/new">
              <Button icon={Plus}>Register Service</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Row 1: KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Services"
              value={stats.totalServices}
              subtext="Registered in workspace"
              icon={Server}
              tone="indigo"
            />
            <StatCard
              label="Average Readiness Score"
              value={`${stats.averageReadinessScore}%`}
              subtext={`Across ${stats.totalAudits || 0} completed audits`}
              icon={Activity}
              tone={
                stats.averageReadinessScore >= 75
                  ? 'emerald'
                  : stats.averageReadinessScore >= 50
                  ? 'amber'
                  : 'red'
              }
            />
            <StatCard
              label="Critical Findings"
              value={stats.criticalFindings}
              subtext="Open high-impact gaps"
              icon={ShieldAlert}
              tone={stats.criticalFindings > 0 ? 'red' : 'emerald'}
            />
            <StatCard
              label="Resolved Findings"
              value={stats.resolvedFindings}
              subtext="Remediated requirements"
              icon={CheckCircle2}
              tone="emerald"
            />
          </div>

          {/* Row 2: Charts */}
          <ReadinessCharts
            readinessDistribution={summary?.readinessDistribution || []}
            servicesByEnvironment={summary?.servicesByEnvironment || []}
            scoreTrend={summary?.scoreTrend || []}
            averageReadinessScore={stats.averageReadinessScore}
          />

          {/* Row 3: Attention Services & Recent Audit Activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Services Requiring Attention
                </h2>
                <Link
                  to="/services"
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  View all
                </Link>
              </div>
              {summary?.servicesRequiringAttention?.length ? (
                <div className="mt-4 divide-y divide-slate-100">
                  {summary.servicesRequiringAttention.map((svc) => (
                    <div
                      key={svc.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <div>
                        <Link
                          to={`/services/${svc.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {svc.name}
                        </Link>
                        <p className="text-slate-500 capitalize">
                          {svc.environment} · {svc.owner}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold ${getScoreTextClass(svc.score)}`}
                        >
                          {svc.score !== null ? `${svc.score}%` : '—'}
                        </span>
                        <StatusBadge
                          variant={getReadinessVariant(svc.classification)}
                        >
                          {svc.classification}
                        </StatusBadge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs text-emerald-700">
                  All registered services currently meet Good or Excellent readiness thresholds.
                </p>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Recent Audit Activity
                </h2>
                <Link
                  to="/audits"
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  Audit log
                </Link>
              </div>
              {summary?.recentAudits?.length ? (
                <div className="mt-4 divide-y divide-slate-100">
                  {summary.recentAudits.map((audit) => (
                    <div
                      key={audit._id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {audit.service?.name || 'Service'}
                        </p>
                        <p className="text-slate-500">
                          {formatDate(audit.createdAt)} · {audit.passedChecks}/
                          {audit.totalChecks} checks passed
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold ${getScoreTextClass(audit.score)}`}
                        >
                          {audit.score}/100
                        </span>
                        <Link
                          to={`/reports?auditId=${audit._id}`}
                          className="text-indigo-600 hover:underline"
                        >
                          Report
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs text-slate-500">
                  No recent audits found for the selected period.
                </p>
              )}
            </Card>
          </div>

          {/* Row 4: Recent Findings & Quick Actions */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Recent Open Findings
                </h2>
                <Link
                  to="/findings"
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  Manage findings
                </Link>
              </div>
              {summary?.recentFindings?.length ? (
                <div className="mt-4 divide-y divide-slate-100">
                  {summary.recentFindings.map((finding) => (
                    <div
                      key={finding._id}
                      className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {finding.title}
                        </p>
                        <p className="text-slate-500">
                          {finding.service?.name || 'Service'} ·{' '}
                          {finding.recommendedAction}
                        </p>
                      </div>
                      <StatusBadge variant={getSeverityVariant(finding.severity)}>
                        <span className="capitalize">{finding.severity}</span>
                      </StatusBadge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs text-emerald-700">
                  No open findings recorded in this period.
                </p>
              )}
            </Card>

            <Card>
              <h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>
              <p className="mt-1 text-xs text-slate-500">
                Common operational readiness workflows.
              </p>
              <div className="mt-4 space-y-2.5">
                <Link to="/services/new" className="block">
                  <Button variant="secondary" icon={Plus} className="w-full justify-start">
                    Register a New Service
                  </Button>
                </Link>
                <Link to="/audits" className="block">
                  <Button
                    variant="secondary"
                    icon={ClipboardCheck}
                    className="w-full justify-start"
                  >
                    Run Readiness Audit
                  </Button>
                </Link>
                <Link to="/findings" className="block">
                  <Button
                    variant="secondary"
                    icon={AlertOctagon}
                    className="w-full justify-start"
                  >
                    Triage Open Findings
                  </Button>
                </Link>
                <Link to="/reports" className="block">
                  <Button
                    variant="secondary"
                    icon={FileText}
                    className="w-full justify-start"
                  >
                    Export Readiness PDF Report
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
