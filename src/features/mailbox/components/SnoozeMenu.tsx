import { useEffect, useMemo, useRef, useState } from 'react';
import { ClockIcon } from '@phosphor-icons/react';

interface SnoozeMenuProps {
  onSnooze: (until: Date) => void;
  disabled?: boolean;
  /** Icon-only trigger (rows, toolbars). */
  iconOnly?: boolean;
  /** Which edge the menu hangs from. */
  align?: 'left' | 'right';
}

function nextWeekday(from: Date, weekday: number, hour: number): Date {
  const d = new Date(from);
  d.setHours(hour, 0, 0, 0);
  const diff = (weekday - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + diff);
  return d;
}

function presets(now: Date): { label: string; at: Date }[] {
  const laterToday = new Date(now.getTime() + 3 * 3600_000);
  laterToday.setMinutes(0, 0, 0);
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  tomorrow.setHours(8, 0, 0, 0);
  return [
    { label: 'Later today', at: laterToday },
    { label: 'Tomorrow morning', at: tomorrow },
    { label: 'This weekend', at: nextWeekday(now, 6, 8) },
    { label: 'Next week', at: nextWeekday(now, 1, 8) },
  ];
}

const fmt = (d: Date) =>
  d.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });

const toLocalInput = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Snooze button with a small popover: four presets plus a custom date and time. */
export default function SnoozeMenu({ onSnooze, disabled, iconOnly, align = 'right' }: SnoozeMenuProps) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const options = useMemo(() => (open ? presets(new Date()) : []), [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    // Capture + stopPropagation: Escape closes only this menu, not the
    // side panel it sits inside.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const pick = (at: Date) => {
    setOpen(false);
    onSnooze(at);
  };

  const customDate = custom ? new Date(custom) : null;
  const customValid = customDate !== null && !Number.isNaN(customDate.getTime()) && customDate.getTime() > Date.now();

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Snooze"
        title="Snooze"
        className={
          iconOnly
            ? 'flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-50'
            : 'chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50'
        }
      >
        <ClockIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
        {!iconOnly && 'Snooze'}
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Snooze until"
          className={`absolute top-full z-30 mt-1 w-64 rounded-xl border border-slate-900/[0.08] bg-white p-1.5 shadow-lift dark:border-white/10 dark:bg-slate-900 dark:shadow-lift-dark ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {options.map((o) => (
            <button
              key={o.label}
              type="button"
              role="menuitem"
              onClick={() => pick(o.at)}
              className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {o.label}
              <span className="font-tabular text-xs text-slate-500 dark:text-slate-400">{fmt(o.at)}</span>
            </button>
          ))}
          <div className="mt-1 border-t border-slate-900/[0.08] px-2 pb-1 pt-2 dark:border-white/10">
            <label htmlFor="snooze-custom" className="block text-xs text-slate-500 dark:text-slate-400">
              Pick a date and time
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="snooze-custom"
                type="datetime-local"
                value={custom}
                min={toLocalInput(new Date())}
                onChange={(e) => setCustom(e.target.value)}
                className="field !h-9 !px-2 !text-xs"
              />
              <button
                type="button"
                disabled={!customValid}
                onClick={() => customDate && pick(customDate)}
                className="btn-primary !h-9 !w-auto !px-3 !text-xs disabled:opacity-50"
              >
                Set
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
