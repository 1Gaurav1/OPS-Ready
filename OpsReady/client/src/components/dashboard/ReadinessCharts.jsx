import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate } from '../../utils/formatters';
import { Card } from '../common';

const READINESS_COLORS = {
  Excellent: '#059669',
  Good: '#4f46e5',
  'Needs Attention': '#d97706',
  Critical: '#dc2626',
  Unaudited: '#94a3b8',
};

const ENV_BAR_COLORS = {
  production: 'bg-slate-900',
  staging: 'bg-indigo-600',
  development: 'bg-sky-500',
};

function TierTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-slate-900">{item.name}</p>
      <p className="mt-0.5 text-slate-600 tabular-nums">
        {item.count} {item.count === 1 ? 'service' : 'services'}
      </p>
    </div>
  );
}

function TrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-slate-900">{item.serviceName}</p>
      <p className="mt-0.5 text-slate-600 tabular-nums">
        Score: <span className="font-semibold text-indigo-600">{item.score}/100</span> (
        {item.classification})
      </p>
      <p className="mt-0.5 text-[11px] text-slate-400">
        {formatDate(item.createdAt)}
      </p>
    </div>
  );
}

export function ReadinessCharts({
  readinessDistribution = [],
  servicesByEnvironment = [],
  scoreTrend = [],
  averageReadinessScore = 0,
}) {
  const totalCount = readinessDistribution.reduce((sum, item) => sum + item.count, 0);
  const nonZeroTiers = readinessDistribution.filter((item) => item.count > 0);
  const envTotal = servicesByEnvironment.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Donut ring + interactive tier legend */}
      <Card className="lg:col-span-5 flex flex-col justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Readiness Tier Breakdown
          </h2>
          <p className="text-xs text-slate-500">
            Distribution across latest service audit scores.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div className="relative h-48 w-full min-w-[160px]">
            <ResponsiveContainer width="100%" height={192} minWidth={160}>
              <PieChart>
                <Pie
                  data={nonZeroTiers.length > 0 ? nonZeroTiers : [{ name: 'Empty', count: 1 }]}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={74}
                  paddingAngle={nonZeroTiers.length > 1 ? 3 : 0}
                  stroke="none"
                >
                  {nonZeroTiers.length > 0 ? (
                    nonZeroTiers.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={READINESS_COLORS[entry.name] || '#64748b'}
                      />
                    ))
                  ) : (
                    <Cell fill="#e2e8f0" />
                  )}
                </Pie>
                {nonZeroTiers.length > 0 ? <Tooltip content={<TierTooltip />} /> : null}
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold tracking-tight text-slate-900 tabular-nums">
                {averageReadinessScore}%
              </span>
              <span className="text-[11px] text-slate-400">avg score</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {readinessDistribution.map((tier) => {
              const pct =
                totalCount > 0 ? Math.round((tier.count / totalCount) * 100) : 0;
              return (
                <div
                  key={tier.name}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: READINESS_COLORS[tier.name] || '#94a3b8',
                      }}
                    />
                    <span className="truncate text-slate-700">{tier.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="font-semibold text-slate-900">{tier.count}</span>
                    <span className="w-8 text-right text-[11px] text-slate-400">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Right: Audit score trend + environment breakdown */}
      <Card className="lg:col-span-7 flex flex-col justify-between space-y-5">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Recent Audit Score Trend
              </h2>
              <p className="text-xs text-slate-500">
                Chronological readiness scores across recent evaluations.
              </p>
            </div>
          </div>

          <div className="mt-3 h-44 w-full min-w-[200px]">
            {scoreTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={176} minWidth={200}>
                <AreaChart
                  data={scoreTrend}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="opsScoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f1f5f9"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="serviceName"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<TrendTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fill="url(#opsScoreFill)"
                    activeDot={{ r: 4, fill: '#4f46e5', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-400">
                Audit trend appears after services are audited.
              </div>
            )}
          </div>
        </div>

        {/* Environment Coverage Strip */}
        <div className="border-t border-slate-100 pt-4">
          <p className="text-xs font-medium text-slate-700">
            Environment Coverage
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {servicesByEnvironment.map((env) => {
              const share =
                envTotal > 0 ? Math.round((env.count / envTotal) * 100) : 0;
              return (
                <div
                  key={env.key || env.name}
                  className="rounded-lg border border-slate-200/80 bg-slate-50/60 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{env.name}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {env.count}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        ENV_BAR_COLORS[env.key] || 'bg-indigo-600'
                      }`}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                    {env.count > 0 && env.avgScore !== undefined
                      ? `Avg readiness: ${env.avgScore}%`
                      : `${share}% of services`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
