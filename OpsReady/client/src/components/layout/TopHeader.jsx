import { useState } from 'react';
import { Bell, ChevronRight, LogOut, Menu, Search, Settings, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getInitials } from '../../utils/formatters';

const ROUTE_TITLES = {
  '/dashboard': 'Overview',
  '/services': 'Service Registry',
  '/services/new': 'Register Service',
  '/audits': 'Readiness Audits',
  '/findings': 'Findings',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export function TopHeader({ user, onOpenMobileMenu, onLogout }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const pageTitle = pathname.startsWith('/services/')
    ? pathname === '/services/new'
      ? 'Register Service'
      : 'Service Details'
    : ROUTE_TITLES[pathname] || 'Workspace';
  const orgName = user?.organization?.name || 'Workspace';

  function handleQuickSearch(event) {
    event.preventDefault();
    const trimmed = searchValue.trim();
    navigate(trimmed ? `/services?q=${encodeURIComponent(trimmed)}` : '/services');
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
      {/* Left: mobile menu + breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav className="flex items-center gap-1.5 text-sm min-w-0" aria-label="Breadcrumb">
          <span className="hidden sm:inline truncate text-slate-500">{orgName}</span>
          <ChevronRight
            className="hidden sm:inline h-3.5 w-3.5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <span className="truncate font-semibold text-slate-900">{pageTitle}</span>
        </nav>
      </div>

      {/* Right: search, notifications, profile menu */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <form onSubmit={handleQuickSearch} className="relative hidden md:block w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search services..."
            aria-label="Quick search"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </form>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((prev) => !prev);
              setMenuOpen(false);
            }}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
          </button>

          {notificationsOpen ? (
            <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
              <p className="text-xs font-semibold text-slate-900">Notifications</p>
              <p className="mt-1.5 text-xs text-slate-500">
                Audit alerts and critical readiness findings will appear here once services are audited.
              </p>
            </div>
          ) : null}
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setNotificationsOpen(false);
            }}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white py-1 pl-1.5 pr-2.5 text-sm transition-colors hover:bg-slate-50 cursor-pointer"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-xs font-semibold text-indigo-700 border border-indigo-200">
              {getInitials(user?.name)}
            </span>
            <span className="hidden sm:inline max-w-[120px] truncate text-xs font-medium text-slate-700">
              {user?.name || 'Account'}
            </span>
          </button>

          {menuOpen ? (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
            >
              <div className="border-b border-slate-100 px-3.5 py-2.5">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {user?.name || 'Engineer'}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {user?.email || 'No email'}
                </p>
              </div>

              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                role="menuitem"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                Workspace settings
              </Link>

              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                role="menuitem"
              >
                <User className="h-3.5 w-3.5 text-slate-400" />
                Profile &amp; role ({user?.role || 'member'})
              </Link>

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout?.();
                }}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                role="menuitem"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
