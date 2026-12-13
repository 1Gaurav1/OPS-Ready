import { ClipboardCheck, Server, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, EmptyState, PageHeader, StatusBadge } from '../components/common';
import { useAuth } from '../hooks/useAuth';

export function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Overview"
        description={`Workspace: ${user?.organization?.name || 'Engineering Workspace'}`}
        badge={<StatusBadge variant="info">Foundation Ready</StatusBadge>}
        actions={
          <Link to="/services">
            <Button icon={Server} size="md">
              Go to Service Registry
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Services', hint: 'Populated in Phase 7' },
          { label: 'Average Readiness Score', hint: 'Populated in Phase 8' },
          { label: 'Critical Findings', hint: 'Populated in Phase 9' },
          { label: 'Resolved Findings', hint: 'Populated in Phase 9' },
        ].map((metric) => (
          <Card key={metric.label}>
            <p className="text-xs font-medium text-slate-500">{metric.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">—</p>
            <p className="mt-1 text-xs text-slate-400">{metric.hint}</p>
          </Card>
        ))}
      </div>

      <EmptyState
        icon={ClipboardCheck}
        title="Dashboard analytics will activate with live service data"
        description="Authentication and the workspace shell are connected. Next phases will populate real metrics, readiness charts, and audit activity from MongoDB."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link to="/services">
              <Button variant="secondary" icon={Server} size="sm">
                View Services Shell
              </Button>
            </Link>
            <Link to="/findings">
              <Button variant="ghost" icon={ShieldAlert} size="sm">
                View Findings Shell
              </Button>
            </Link>
          </div>
        }
      />
    </div>
  );
}
