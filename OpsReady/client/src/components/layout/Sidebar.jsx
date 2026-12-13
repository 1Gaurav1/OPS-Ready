import {
  AlertOctagon,
  Building2,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  LogOut,
  Server,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../utils/cn';
import { getInitials } from '../../utils/formatters';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/audits', label: 'Audits', icon: ClipboardCheck },
  { to: '/findings', label: 'Findings', icon: AlertOctagon },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ user, onLogout, openMobile, onCloseMobile }) {
  const orgName = user?.organization?.name || 'Engineering Workspace';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#090d16] text-slate-300 border-r border-slate-800/70">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/70">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-sm font-semibold tracking-tight text-white">
              OpsReady
            </span>
            <span className="block text-[11px] text-slate-400">
              Service Readiness
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Organization badge */}
      <div className="px-3.5 pt-4 pb-2">
        <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/[0.07] text-slate-300">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-100">{orgName}</p>
            <p className="truncate text-[11px] text-slate-400 capitalize">
              {user?.role || 'Member'}
            </p>
          </div>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Main navigation">
        <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
          Workspace
        </p>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all duration-150',
                  isActive
                    ? 'bg-white/[0.09] text-white'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0 transition-colors duration-150',
                      isActive
                        ? 'text-indigo-400'
                        : 'text-slate-500 group-hover:text-slate-300'
                    )}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                  {isActive ? (
                    <span
                      className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-400"
                      aria-hidden="true"
                    />
                  ) : null}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User profile footer */}
      <div className="border-t border-slate-800/70 p-3">
        <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-slate-200 border border-white/10">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-100">
                {user?.name || 'Engineer'}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {user?.email || 'signed-in'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-red-400 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {openMobile ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="animate-backdrop-enter fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      ) : null}
    </>
  );
}
