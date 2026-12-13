import { useCallback, useState } from 'react';
import {
  ClipboardCheck,
  Eye,
  Pencil,
  Plus,
  Search,
  Server,
  Trash2,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
} from '../components/common';
import { DeleteServiceModal, ServiceForm } from '../components/services';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDebounce } from '../hooks/useDebounce';
import { getErrorMessage } from '../services/api';
import {
  deleteService,
  fetchServices,
  runServiceAudit,
  updateService,
} from '../services/serviceRegistryService';
import { formatDate } from '../utils/formatters';
import {
  getReadinessVariant,
  getScoreBarClass,
  getScoreTextClass,
  getServiceStatusVariant,
} from '../utils/readiness';

const ENV_FILTERS = [
  { value: 'all', label: 'All Environments' },
  { value: 'production', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'development', label: 'Development' },
];

const READINESS_FILTERS = [
  { value: 'all', label: 'All Readiness Levels' },
  { value: 'Excellent', label: 'Excellent (90–100)' },
  { value: 'Good', label: 'Good (75–89)' },
  { value: 'Needs Attention', label: 'Needs Attention (50–74)' },
  { value: 'Critical', label: 'Critical (0–49)' },
];

export function ServicesPage() {
  const [searchParams] = useSearchParams();
  const [notice, setNotice] = useState('');

  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '');
  const debouncedSearch = useDebounce(searchInput, 250);
  const [environment, setEnvironment] = useState('all');
  const [readiness, setReadiness] = useState('all');

  const [editingService, setEditingService] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const [deletingService, setDeletingService] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [auditingId, setAuditingId] = useState(null);

  const fetcher = useCallback(
    () =>
      fetchServices({
        q: debouncedSearch || undefined,
        environment: environment !== 'all' ? environment : undefined,
        readiness: readiness !== 'all' ? readiness : undefined,
        limit: 50,
      }),
    [debouncedSearch, environment, readiness]
  );

  const {
    data,
    loading,
    error,
    setError,
    reload: loadServices,
  } = useAsyncData(fetcher, 'Failed to load services.');

  const services = data?.services || [];

  async function handleRunAudit(service) {
    setAuditingId(service._id);
    setNotice('');
    try {
      const result = await runServiceAudit(service._id);
      setNotice(
        `Audit completed for "${service.name}": ${result.audit.score}/100 (${result.audit.classification}).`
      );
      await loadServices();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to run readiness audit.'));
    } finally {
      setAuditingId(null);
    }
  }

  async function handleUpdateService(payload) {
    if (!editingService) return;
    setSavingEdit(true);
    setEditError('');
    try {
      const result = await updateService(editingService._id, payload);
      setEditingService(null);
      setNotice(
        result.recalculated
          ? `Updated "${result.service.name}" and recalculated readiness score (${result.audit?.score ?? 0}/100).`
          : `Updated "${result.service.name}".`
      );
      await loadServices();
    } catch (err) {
      setEditError(getErrorMessage(err, 'Unable to update service.'));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingService) return;
    setDeleting(true);
    try {
      await deleteService(deletingService._id);
      setNotice(`Service "${deletingService.name}" was deleted.`);
      setDeletingService(null);
      await loadServices();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to delete service.'));
      setDeletingService(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Registry"
        description="Manage software services, ownership, operational metadata, and readiness status."
        badge={<StatusBadge variant="info">{services.length} services</StatusBadge>}
        actions={
          <Link to="/services/new">
            <Button icon={Plus}>Add Service</Button>
          </Link>
        }
      />

      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="ml-4 text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Filter Bar */}
      <Card padding={false} className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <Input
              icon={Search}
              placeholder="Search by service name, owner, or technology..."
              aria-label="Search services"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by environment"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              options={ENV_FILTERS}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by readiness status"
              value={readiness}
              onChange={(e) => setReadiness(e.target.value)}
              options={READINESS_FILTERS}
            />
          </div>
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <Card className="space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="h-12 w-full" />
          ))}
        </Card>
      ) : error ? (
        <ErrorState message={error} onRetry={loadServices} />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Server}
          title={
            debouncedSearch || environment !== 'all' || readiness !== 'all'
              ? 'No matching services found'
              : 'No services registered yet'
          }
          description={
            debouncedSearch || environment !== 'all' || readiness !== 'all'
              ? 'Try clearing or adjusting your search query and filters.'
              : 'Register your first microservice or API to start evaluating production readiness.'
          }
          action={
            <Link to="/services/new">
              <Button icon={Plus}>Register First Service</Button>
            </Link>
          }
        />
      ) : (
        <Card padding={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Service</th>
                  <th className="px-4 py-3.5">Owner</th>
                  <th className="px-4 py-3.5">Environment</th>
                  <th className="px-4 py-3.5">Readiness Score</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Last Audit</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {services.map((service) => {
                  const score = service.latestAudit?.score ?? null;
                  const classification = service.latestAudit?.classification || 'Unaudited';
                  const ownerDisplay =
                    service.owner || service.ownerTeam || 'Unassigned';

                  return (
                    <tr
                      key={service._id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/services/${service._id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {service.name}
                        </Link>
                        {service.technology ? (
                          <p className="mt-0.5 text-xs text-slate-500">
                            {service.technology}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {ownerDisplay}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                          {service.environment}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-20">
                            <div className="flex items-center justify-between text-xs font-semibold">
                              <span className={getScoreTextClass(score)}>
                                {score !== null ? `${score}%` : '—'}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${getScoreBarClass(score)}`}
                                style={{ width: `${score ?? 0}%` }}
                              />
                            </div>
                          </div>
                          <StatusBadge variant={getReadinessVariant(classification)}>
                            {classification}
                          </StatusBadge>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge variant={getServiceStatusVariant(service.status)}>
                          <span className="capitalize">{service.status || 'active'}</span>
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(service.latestAudit?.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/services/${service._id}`}
                            title="View service details"
                            aria-label={`View ${service.name}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleRunAudit(service)}
                            disabled={auditingId === service._id}
                            title="Run readiness audit"
                            aria-label={`Run audit for ${service.name}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-50 cursor-pointer"
                          >
                            <ClipboardCheck className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditError('');
                              setEditingService(service);
                            }}
                            title="Edit service"
                            aria-label={`Edit ${service.name}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingService(service)}
                            title="Delete service"
                            aria-label={`Delete ${service.name}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Edit Modal */}
      <Modal
        open={Boolean(editingService)}
        onClose={() => setEditingService(null)}
        title={`Edit ${editingService?.name || 'Service'}`}
        description="Operational metadata changes automatically recalculate the readiness score."
        size="xl"
      >
        {editingService ? (
          <ServiceForm
            initialData={editingService}
            onSubmit={handleUpdateService}
            onCancel={() => setEditingService(null)}
            submitting={savingEdit}
            serverError={editError}
            submitLabel="Update Service"
          />
        ) : null}
      </Modal>

      {/* Delete Confirmation */}
      <DeleteServiceModal
        service={deletingService}
        open={Boolean(deletingService)}
        onClose={() => setDeletingService(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />
    </div>
  );
}
