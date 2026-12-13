import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from '../common';

export function DeleteServiceModal({
  service,
  open,
  onClose,
  onConfirm,
  deleting = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete service"
      description="This action permanently removes the service and its audit history."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={deleting}>
            {deleting ? 'Deleting...' : 'Delete Service'}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="text-sm text-slate-600">
          <p>
            Are you sure you want to delete{' '}
            <span className="font-semibold text-slate-900">{service?.name}</span> (
            {service?.environment})?
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            All associated audits and findings for this service will also be removed.
          </p>
        </div>
      </div>
    </Modal>
  );
}
