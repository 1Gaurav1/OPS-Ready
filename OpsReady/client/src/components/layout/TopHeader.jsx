import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronRight, LogOut, Menu, Search, Settings, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { fetchFindings } from '../../services/findingService';
import { getInitials } from '../../utils/formatters';

const ROUTE_TITLES = {
  '/dashboard': 'Overview',
  '/services': 'Services',
  '/services/new': 'New Service',
  '/audits': 'Audits',
  '/findings': 'Findings',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export function TopHeader({ user, onOpenMobileMenu, onLogout }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [recentOpenFindings, setRecentOpenFindings] = useState([]);
  const [searchValue, setSearchValue] = useState('');

  const headerActionsRef = useRef(null);
  const searchInputRef = useRef(null);

  const pageTitle = pathname.startsWith('/services/')
    ? pathname === '/services/new'
      ? 'New Service'
      : 'Service Details'
    : ROUTE_TITLES[pathname] || 'Workspace';
  const orgName = user?.organization?.name || 'Workspace';

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        headerActionsRef.current &&
        !headerActionsRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
        setNotificationsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setNotificationsOpen(false);
      }
      if (
        event.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  function handleQuickSearch(event) {
    event.preventDefault();
    const trimmed = searchValue.trim();
    navigate(trimmed ? `/services?q=${encodeURIComponent(trimmed)}` : '/services');
  }

  function handleToggleNotifications() {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    setMenuOpen(false);
    if (next) {
      fetchFindings({ status: 'open', limit: 4 })
        .then((res) => setRecentOpenFindings(res.findings || []))
        .catch(() => {});
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden cursor-pointer"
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

      {/* Right controls */}
      <div ref={headerActionsRef} className="flex items-center gap-2.5 sm:gap-3">
        <form onSubmit={handleQuickSearch} className="relative hidden md:block w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search services..."
            aria-label="Quick search"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-8 text-[13px] text-slate-900 placeholder:text-slate-400 transition-all duration-150 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <kbd
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400"
            aria-hidden="true"
          >
            /
          </kbd>
        </form>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={handleToggleNotifications}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
          >
            <Bell className="h-4 w-4" />
          </button>

          {notificationsOpen ? (
            <div className="animate-dropdown-enter absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900">Open Findings</p>
                <Link
                  to="/findings"
                  onClick={() => setNotificationsOpen(false)}
                  className="text-[11px] font-medium text-indigo-600 hover:underline"
                >
                  View all
                </Link>
              </div>
              {recentOpenFindings.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  No open findings at the moment.
                </p>
              ) : (
                <div className="mt-2 divide-y divide-slate-100">
                  {recentOpenFindings.map((item) => (
                    <Link
                      key={item._id}
                      to={item.service?._id ? `/services/${item.service._id}` : '/findings'}
                      onClick={() => setNotificationsOpen(false)}
                      className="block rounded-lg px-2 py-2 transition-colors hover:bg-slate-50"
                    >
                      <p className="truncate text-xs font-medium text-slate-900">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 capitalize">
                        {item.service?.name || 'Service'} · {item.severity}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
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
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-semibold text-white">
              {getInitials(user?.name)}
            </span>
            <span className="hidden sm:inline max-w-[120px] truncate text-xs font-medium text-slate-700">
              {user?.name || 'Account'}
            </span>
          </button>

          {menuOpen ? (
            <div
              role="menu"
              className="animate-dropdown-enter absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5"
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
                className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                role="menuitem"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                Workspace settings
              </Link>

              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                role="menuitem"
              >
                <User className="h-3.5 w-3.5 text-slate-400" />
                Role: <span className="capitalize">{user?.role || 'member'}</span>
              </Link>

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout?.();
                }}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs font-medium text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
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
