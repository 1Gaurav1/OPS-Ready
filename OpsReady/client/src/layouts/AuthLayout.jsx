import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { Outlet } from 'react-router-dom';

const PILLARS = [
  {
    title: 'Centralized Service Registry',
    detail: 'Track ownership, environments, health endpoints, and escalation paths in one place.',
  },
  {
    title: 'Deterministic Readiness Scoring',
    detail: 'Evaluate every service against a transparent 100-point operational rubric.',
  },
  {
    title: 'Prioritized Findings & Reports',
    detail: 'Surface missing runbooks, monitoring, and rollback docs before production incidents hit.',
  },
];

export function AuthLayout() {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12 bg-slate-50">
      {/* Left enterprise product panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#0b1120] p-10 text-slate-200 border-r border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-white">
              OpsReady
            </span>
          </div>

          <div className="mt-14 max-w-md">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              Engineering Reliability Platform
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white leading-tight">
              Know what&apos;s missing before production finds out.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Standardize operational readiness across microservices, pipelines, and incident response workflows.
            </p>
          </div>

          <div className="mt-10 space-y-5 max-w-md">
            {PILLARS.map((pillar) => (
              <div key={pillar.title} className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-sm font-medium text-slate-100">{pillar.title}</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    {pillar.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-500">
          OpsReady &middot; Service Readiness &amp; Reliability Auditor
        </p>
      </div>

      {/* Right authentication card column */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-base font-semibold tracking-tight text-slate-900">
            OpsReady
          </span>
        </div>

        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
