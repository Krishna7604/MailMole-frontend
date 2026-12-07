import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SignOutIcon, XIcon } from '@phosphor-icons/react';
import { useAuthStore } from '../../store/useAuthStore';
import { useLogout } from '../../lib/api/auth';
import { navigation } from '../../lib/navigation';
import { routeKey, useViewConfig } from '../../lib/viewConfig';
import MailMoleMark from '../brand/MailMoleMark';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const logout = useLogout();
  const viewConfig = useViewConfig();
  const visibleNav = navigation.filter((item) => !viewConfig.sidebar.hidden.includes(routeKey(item.href)));

  // Escape closes the mobile drawer; the hidden off-canvas panel is inert
  // so its links never trap keyboard focus while translated away.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      {/* Mobile sidebar overlay */}
      <div
        className={`${open ? 'opacity-100' : 'pointer-events-none opacity-0'} fixed inset-0 z-40 bg-black/50 transition-opacity duration-200 ease-[var(--ease-spring)] dark:bg-black/70 lg:hidden`}
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Sidebar: invisible (not just translated away) when closed on mobile,
        so its links never trap keyboard focus. Always visible on lg. */}
      <div
        className={`${open ? 'visible translate-x-0' : 'invisible -translate-x-full'} fixed inset-y-0 left-0 z-50 w-64 transform transition-[transform,visibility] duration-200 ease-[var(--ease-spring)] lg:static lg:visible lg:z-auto lg:translate-x-0 ${open ? 'shadow-lift dark:shadow-lift-dark' : ''} lg:shadow-none`}
      >
        <div className="flex h-full flex-col border-r border-slate-900/[0.08] bg-white dark:border-white/10 dark:bg-slate-900">
          <div className="flex h-14 shrink-0 items-center justify-between px-4">
            <MailMoleMark size="sm" withLabel />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="-me-2 rounded-lg p-2 text-slate-500 transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50 lg:hidden"
            >
              <XIcon weight="regular" className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto px-3">
            <nav className="flex-1 space-y-0.5 pb-4" aria-label="Main">
              {visibleNav.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={onClose}
                    className={`group flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 ease-[var(--ease-spring)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      isActive
                        ? 'bg-slate-100 text-slate-900 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] dark:bg-slate-800 dark:text-slate-50 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50'
                    }`}
                  >
                    <item.icon
                      weight="regular"
                      className={`h-[18px] w-[18px] flex-shrink-0 transition-colors duration-150 ${
                        isActive
                          ? 'text-brand-600 dark:text-brand-400'
                          : 'text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200'
                      }`}
                      aria-hidden="true"
                    />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto border-t border-slate-900/[0.08] py-3 dark:border-white/10">
              <div className="flex h-9 items-center gap-2.5 px-2.5">
                <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {(user?.name || user?.email || '?').charAt(0).toUpperCase()}
                </span>
                <span className="truncate text-sm text-slate-700 dark:text-slate-200">
                  {user?.name || user?.email}
                </span>
              </div>
              <button
                onClick={logout}
                className="group mt-0.5 flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-slate-600 transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50"
              >
                <SignOutIcon
                  weight="regular"
                  className="h-[18px] w-[18px] flex-shrink-0 text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200"
                  aria-hidden="true"
                />
                Log out
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
