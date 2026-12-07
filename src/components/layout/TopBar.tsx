import { Link, useLocation } from 'react-router-dom';
import { BellSimpleIcon, ListIcon } from '@phosphor-icons/react';
import { useAuthStore } from '../../store/useAuthStore';
import { navigation } from '../../lib/navigation';

interface TopBarProps {
  onOpenSidebar: () => void;
}

export default function TopBar({ onOpenSidebar }: TopBarProps) {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);

  // Prefix match so nested routes (?thread= panels, /accounts/callback)
  // keep their section title instead of falling back to "MailMole".
  const currentPage = [...navigation]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => location.pathname === item.href || location.pathname.startsWith(`${item.href}/`));

  return (
    <header className="sticky top-0 z-30 flex h-14 flex-shrink-0 border-b border-slate-900/[0.08] bg-white dark:border-white/10 dark:bg-slate-900">
      <div className="flex flex-1 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="-ms-1 rounded-lg p-2 text-slate-500 transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50 lg:hidden"
            onClick={onOpenSidebar}
          >
            <span className="sr-only">Open sidebar</span>
            <ListIcon weight="regular" className="h-5 w-5" aria-hidden="true" />
          </button>
          <h1 className="text-base font-medium text-slate-900 dark:text-slate-50">
            {currentPage?.name ?? 'MailMole'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {/* Sync health lives on Accounts, so the bell jumps there. */}
          <Link
            to="/app/accounts"
            title="Sync health"
            aria-label="View sync health"
            className="rounded-lg p-2 text-slate-500 transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
          >
            <span className="sr-only">Sync health</span>
            <BellSimpleIcon weight="regular" className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
          <span className="hidden text-sm text-slate-600 md:block dark:text-slate-300">
            {user?.name || user?.email}
          </span>
        </div>
      </div>
    </header>
  );
}
