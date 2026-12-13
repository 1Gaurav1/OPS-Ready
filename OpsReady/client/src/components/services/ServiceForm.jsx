import { useState } from 'react';
import { Button, Input, Select, Textarea } from '../common';

const ENVIRONMENT_OPTIONS = [
  { value: 'production', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'development', label: 'Development' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'deprecated', label: 'Deprecated' },
  { value: 'archived', label: 'Archived' },
];

function buildInitialState(initialData) {
  return {
    name: initialData?.name || '',
    description: initialData?.description || '',
    owner: initialData?.owner || '',
    ownerTeam: initialData?.ownerTeam || '',
    environment: initialData?.environment || 'production',
    status: initialData?.status || 'active',
    technology: initialData?.technology || '',
    repositoryUrl: initialData?.repositoryUrl || '',
    documentationUrl: initialData?.documentationUrl || '',
    healthCheckUrl: initialData?.healthCheckUrl || '',
    runbookUrl: initialData?.runbookUrl || '',
    rollbackInstructions: initialData?.rollbackInstructions || '',
    alertContact: initialData?.alertContact || '',
    contactEmail: initialData?.contactEmail || '',
    dependenciesText: Array.isArray(initialData?.dependencies)
      ? initialData.dependencies.join(', ')
      : '',
    monitoringConfigured: Boolean(initialData?.monitoringConfigured),
    deploymentPipelineConfigured: Boolean(initialData?.deploymentPipelineConfigured),
  };
}

export function ServiceForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitting = false,
  serverError = '',
  submitLabel = 'Save Service',
}) {
  const [form, setForm] = useState(() => buildInitialState(initialData));
  const [validationError, setValidationError] = useState('');

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (validationError) setValidationError('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!form.name.trim() || form.name.trim().length < 2) {
      setValidationError('Service name must be at least 2 characters.');
      return;
    }

    const dependencies = form.dependenciesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    onSubmit({
      name: form.name.trim(),
      description: form.description.trim(),
      owner: form.owner.trim(),
      ownerTeam: form.ownerTeam.trim(),
      environment: form.environment,
      status: form.status,
      technology: form.technology.trim(),
      repositoryUrl: form.repositoryUrl.trim(),
      documentationUrl: form.documentationUrl.trim(),
      healthCheckUrl: form.healthCheckUrl.trim(),
      runbookUrl: form.runbookUrl.trim(),
      rollbackInstructions: form.rollbackInstructions.trim(),
      alertContact: form.alertContact.trim(),
      contactEmail: form.contactEmail.trim(),
      dependencies,
      monitoringConfigured: form.monitoringConfigured,
      deploymentPipelineConfigured: form.deploymentPipelineConfigured,
    });
  }

  const displayedError = validationError || serverError;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {displayedError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {displayedError}
        </div>
      ) : null}

      <div className="space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Service Identity &amp; Ownership
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Service Name"
            name="name"
            placeholder="e.g. Payments API"
            value={form.name}
            onChange={handleChange}
            required
          />
          <Input
            label="Technology Stack"
            name="technology"
            placeholder="e.g. Node.js, Express, MongoDB"
            value={form.technology}
            onChange={handleChange}
          />
          <Select
            label="Environment"
            name="environment"
            value={form.environment}
            onChange={handleChange}
            options={ENVIRONMENT_OPTIONS}
          />
          <Select
            label="Operational Status"
            name="status"
            value={form.status}
            onChange={handleChange}
            options={STATUS_OPTIONS}
          />
          <Input
            label="Primary Owner"
            name="owner"
            placeholder="e.g. Akash Singh"
            helperText="Assign an engineer or maintainer (+15 pts)."
            value={form.owner}
            onChange={handleChange}
          />
          <Input
            label="Owning Team"
            name="ownerTeam"
            placeholder="e.g. Core Payments Platform"
            value={form.ownerTeam}
            onChange={handleChange}
          />
        </div>
        <Textarea
          label="Description"
          name="description"
          rows={2}
          placeholder="Brief overview of what this service owns and serves."
          value={form.description}
          onChange={handleChange}
        />
      </div>

      <div className="border-t border-slate-100 pt-5 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Operational Readiness Metadata
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Health Check Endpoint"
            name="healthCheckUrl"
            placeholder="https://api.example.com/health or /health"
            helperText="Liveness or readiness probe URL (+15 pts)."
            value={form.healthCheckUrl}
            onChange={handleChange}
          />
          <Input
            label="Incident Runbook URL"
            name="runbookUrl"
            placeholder="https://docs.example.com/runbooks/payments"
            helperText="On-call diagnostic playbook (+15 pts)."
            value={form.runbookUrl}
            onChange={handleChange}
          />
          <Input
            label="Alert Escalation Contact"
            name="alertContact"
            placeholder="#oncall-payments or PagerDuty policy"
            helperText="Pager, Slack channel, or escalation alias (+10 pts)."
            value={form.alertContact}
            onChange={handleChange}
          />
          <Input
            label="Contact Email"
            name="contactEmail"
            type="email"
            placeholder="oncall-payments@company.io"
            value={form.contactEmail}
            onChange={handleChange}
          />
          <Input
            label="Repository URL"
            name="repositoryUrl"
            placeholder="https://github.com/org/payments-api"
            value={form.repositoryUrl}
            onChange={handleChange}
          />
          <Input
            label="Dependencies"
            name="dependenciesText"
            placeholder="auth-service, postgres-primary, redis"
            helperText="Comma-separated upstream/downstream services."
            value={form.dependenciesText}
            onChange={handleChange}
          />
        </div>

        <Textarea
          label="Rollback Instructions"
          name="rollbackInstructions"
          rows={3}
          placeholder="Document verified steps to revert a faulty deployment."
          helperText="Recovery procedure for failed releases (+15 pts)."
          value={form.rollbackInstructions}
          onChange={handleChange}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
          <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 cursor-pointer hover:border-slate-300">
            <input
              type="checkbox"
              name="monitoringConfigured"
              checked={form.monitoringConfigured}
              onChange={handleChange}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <span className="block text-xs font-semibold text-slate-900">
                Monitoring Configured (20 pts)
              </span>
              <span className="block text-[11px] text-slate-500">
                Dashboards, latency, and error-rate metrics are active.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 cursor-pointer hover:border-slate-300">
            <input
              type="checkbox"
              name="deploymentPipelineConfigured"
              checked={form.deploymentPipelineConfigured}
              onChange={handleChange}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <span className="block text-xs font-semibold text-slate-900">
                Deployment Pipeline Configured (10 pts)
              </span>
              <span className="block text-[11px] text-slate-500">
                Automated CI/CD build and deployment pipeline is active.
              </span>
            </div>
          </label>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" loading={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
