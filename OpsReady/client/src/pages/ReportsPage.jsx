import { FileText } from 'lucide-react';
import { EmptyState, PageHeader, StatusBadge } from '../components/common';

export function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Export service-wise readiness summaries and downloadable PDF audit reports."
        badge={<StatusBadge variant="neutral">Phase 11 Module</StatusBadge>}
      />

      <EmptyState
        icon={FileText}
        title="Audit Reporting ready for Phase 11"
        description="Completed audits and remediations will be exportable as structured printable and PDF readiness reports."
      />
    </div>
  );
}
