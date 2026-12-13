import { AlertOctagon } from 'lucide-react';
import { EmptyState, PageHeader, StatusBadge } from '../components/common';

export function FindingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Findings"
        description="Track, prioritize, and resolve missing operational readiness requirements."
        badge={<StatusBadge variant="neutral">Phase 9 Module</StatusBadge>}
      />

      <EmptyState
        icon={AlertOctagon}
        title="Findings Management ready for Phase 9"
        description="Failed readiness checks will automatically generate deduplicated findings with severity levels and recommended remediation actions."
      />
    </div>
  );
}
