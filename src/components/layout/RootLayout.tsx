import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { ChatCircleDotsIcon } from '@phosphor-icons/react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import PageTransition from './PageTransition';
import SyncHealthBanner from './SyncHealthBanner';
import ToastHost from '../ui/ToastHost';
import MolePanel from '../../features/mole/MolePanel';
import { useViewConfig } from '../../lib/viewConfig';
import { useRealtime } from '../../lib/ws/useRealtime';

/** Applies the ViewConfig theme + accent to <html> (drives .dark and [data-accent]). */
function ThemeEffect() {
  const viewConfig = useViewConfig();
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', viewConfig.theme === 'dark');
    root.dataset.accent = viewConfig.accent;
  }, [viewConfig.theme, viewConfig.accent]);
  return null;
}

export default function RootLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [moleOpen, setMoleOpen] = useState(false);
  // Single shared socket for the session (mount here, never per-page).
  useRealtime();

  // ⌘K / Ctrl+K opens Mole Chat from anywhere in the app. Escape and the
  // scrim close it from inside the panel, so the exit animation plays.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMoleOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    // dvh, not vh: iOS Safari's dynamic toolbar makes vh jump on scroll.
    <div className="relative flex h-[100dvh] bg-slate-50 dark:bg-slate-950">
      <ThemeEffect />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar onOpenSidebar={() => setSidebarOpen(true)} />
        <SyncHealthBanner />
        <main className="flex-1 overflow-y-auto">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </main>
      </div>

      {!moleOpen && (
        <button
          type="button"
          onClick={() => setMoleOpen(true)}
          title="Mole Chat (⌘K)"
          aria-label="Open Mole chat"
          className="fixed bottom-6 right-6 z-30 flex h-12 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-[var(--ease-spring)] hover:bg-brand-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:bg-brand-400 dark:text-slate-950 dark:hover:bg-brand-300 dark:focus-visible:ring-offset-slate-950"
        >
          <ChatCircleDotsIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
          Ask Mole
          <span className="keycap !text-current opacity-80">⌘K</span>
        </button>
      )}
      <ToastHost />
      {moleOpen && <MolePanel onClose={() => setMoleOpen(false)} />}
    </div>
  );
}