import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../common';

const READINESS_COLORS = {
  Excellent: '#059669',
  Good: '#4f46e5',
  'Needs Attention': '#d97706',
  Critical: '#dc2626',
  Unaudited: '#94a3b8',
};

const ENV_COLORS = {
  production: '#0f172a',
  staging: '#4f46e5',
  development: '#0ea5e9',
};

export function ReadinessCharts({
  readinessDistribution = [],
  servicesByEnvironment = [],
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Readiness Distribution
          </h2>
          <p className="text-xs text-slate-500">
            Services grouped by their latest deterministic audit tier.
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height={250} minWidth={200}>
            <BarChart
              data={readinessDistribution}
              margin={{ top: 8, right: 12, left: -18, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#f8fafc' }}
                contentStyle={{
                  borderRadius: '8px',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="Services" radius={[6, 6, 0, 0]} maxBarSize={44}>
                {readinessDistribution.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={READINESS_COLORS[entry.name] || '#64748b'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Services by Environment
          </h2>
          <p className="text-xs text-slate-500">
            Registered workload distribution across deployment stages.
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height={250} minWidth={200}>
            <BarChart
              data={servicesByEnvironment}
              margin={{ top: 8, right: 12, left: -18, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#f8fafc' }}
                contentStyle={{
                  borderRadius: '8px',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="Services" radius={[6, 6, 0, 0]} maxBarSize={52}>
                {servicesByEnvironment.map((entry) => (
                  <Cell
                    key={entry.key || entry.name}
                    fill={ENV_COLORS[entry.key] || '#4f46e5'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
