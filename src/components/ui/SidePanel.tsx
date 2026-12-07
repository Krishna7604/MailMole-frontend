import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import usePanelFocus from '../a11y/usePanelFocus';

// Keep in step with .animate-panel-out in index.css.
const EXIT_MS = 180;

interface SidePanelProps {
  label: string;
  /** Called once the exit animation has finished: unmount the panel here. */
  onClose: () => void;
  /** Tailwind max-width classes for the panel. */
  width?: string;
  /** Children may be a function that receives `close`, which plays the exit animation. */
  children: ReactNode | ((close: () => void) => ReactNode);
}

/**
 * Right-hand modal panel over a dimmed page. It slides in and out. Focus moves
 * in on open, the page behind stops scrolling, and Escape or a click on the
 * scrim closes it. Closing from inside goes through `close` so the exit plays.
 */
export default function SidePanel({
  label,
  onClose,
  width = 'sm:max-w-xl lg:max-w-2xl',
  children,
}: SidePanelProps) {
  const ref = useRef<HTMLElement>(null);
  const [closing, setClosing] = useState(false);
  const timer = useRef<number>(undefined);
  usePanelFocus(ref);

  const close = useCallback(() => {
    if (timer.current !== undefined) return;
    setClosing(true);
    timer.current = window.setTimeout(onClose, EXIT_MS);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={label}>
      <div
        className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} absolute inset-0 bg-black/50 dark:bg-black/70`}
        onClick={close}
      />
      <aside
        ref={ref}
        tabIndex={-1}
        className={`${closing ? 'animate-panel-out' : 'animate-panel-in'} absolute inset-y-0 right-0 flex w-full flex-col overscroll-contain border-l border-slate-900/[0.08] bg-white shadow-lift outline-none dark:border-white/10 dark:bg-slate-900 dark:shadow-lift-dark ${width}`}
      >
        {typeof children === 'function' ? children(close) : children}
      </aside>
    </div>
  );
}
