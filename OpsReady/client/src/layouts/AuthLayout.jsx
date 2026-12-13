import { ShieldCheck } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';

const RUBRIC_PREVIEW = [
  { check: 'monitoring.enabled', weight: '20 pts', state: 'PASS' },
  { check: 'service.owner', weight: '15 pts', state: 'PASS' },
  { check: 'healthcheck.endpoint', weight: '15 pts', state: 'PASS' },
  { check: 'incident.runbook', weight: '15 pts', state: 'PASS' },
  { check: 'deployment.rollback', weight: '15 pts', state: 'FAIL' },
  { check: 'pipeline.ci_cd', weight: '10 pts', state: 'PASS' },
  { check: 'alerts.escalation', weight: '10 pts', state: 'PASS' },
];

export function AuthLayout() {
  const { pathname } = useLocation();

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12 bg-[#fafafa]">
      {/* Left architectural column */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#090d16] bg-hairline-grid p-10 text-slate-300 border-r border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-semibold tracking-tight text-white">
              OpsReady
            </span>
          </div>

          <div className="mt-12 max-w-md">
            <h1 className="text-2xl font-semibold tracking-tight text-white leading-snug">
              Know what&apos;s missing before production finds out.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              A deterministic operational readiness registry for engineering teams auditing ownership, monitoring, runbooks, and rollback safety.
            </p>
          </div>

          {/* Quiet console-style readiness preview */}
          <div className="mt-10 max-w-md rounded-xl border border-slate-800 bg-[#0d1320]/90 p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 font-mono text-[11px] text-slate-400">
              <span>service: payments-api (prod)</span>
              <span className="text-slate-200">score: 85 / 100</span>
            </div>
            <div className="mt-2.5 space-y-1.5 font-mono text-xs">
              {RUBRIC_PREVIEW.map((row) => (
                <div
                  key={row.check}
                  className="flex items-center justify-between py-0.5"
                >
                  <span className="text-slate-300">{row.check}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500 tabular-nums">{row.weight}</span>
                    <span
                      className={
                        row.state === 'PASS'
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                      }
                    >
                      {row.state}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          OpsReady · Service Readiness &amp; Reliability Auditor
        </p>
      </div>

      {/* Right form column */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-base font-semibold tracking-tight text-slate-900">
            OpsReady
          </span>
        </div>

        <div key={pathname} className="animate-page-enter w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
