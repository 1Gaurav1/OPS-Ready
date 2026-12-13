import { Plus, Server } from 'lucide-react';
import { Button, EmptyState, PageHeader, StatusBadge } from '../components/common';

export function ServicesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Registry"
        description="Centralized catalog of microservices, APIs, and operational metadata."
        badge={<StatusBadge variant="neutral">Phase 7 Module</StatusBadge>}
        actions={
          <Button icon={Plus} disabled title="Service creation unlocks in Phase 7">
            Add Service
          </Button>
        }
      />

      <EmptyState
        icon={Server}
        title="Service Registry module ready for Phase 7"
        description="Once approved to proceed past Phase 6, this page will connect to /api/services for full CRUD, environment filtering, and search."
      />
    </div>
  );
}
