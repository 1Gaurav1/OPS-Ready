import { Building2, Shield, User } from 'lucide-react';
import { Card, PageHeader, StatusBadge } from '../components/common';
import { useAuth } from '../hooks/useAuth';

export function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspace & Profile Settings"
        description="View your authenticated engineer profile and organization details."
        badge={<StatusBadge variant="success">Authenticated</StatusBadge>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <User className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">Engineer Account</h2>
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Full name</dt>
              <dd className="font-medium text-slate-900">{user?.name || '—'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{user?.email || '—'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Role</dt>
              <dd className="capitalize font-medium text-slate-900">{user?.role || '—'}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Building2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">Organization</h2>
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Organization name</dt>
              <dd className="font-medium text-slate-900">
                {user?.organization?.name || '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Session security</dt>
              <dd className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                HttpOnly JWT Cookie
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
