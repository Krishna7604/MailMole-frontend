import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { CaretDownIcon, ChatsIcon, CheckIcon, ClockCounterClockwiseIcon, XIcon } from '@phosphor-icons/react';
import type { Conversation } from '../../lib/api/conversations';
import { timeAgo } from '../../lib/accountHealth';

interface SessionMenuProps {
  sessions: Conversation[];
  /** The chat on screen; null = a new chat not sent yet. */
  activeId: number | null;
  /** False while a tracker or Today fills the big section. */
  chatOnScreen: boolean;
  loading: boolean;
  onSelect: (id: number) => void;
  onDelete: (id: number) => void;
  deletingId: number | null;
}

/**
 * The chat header's session switcher: the current chat's title, and a "Previous chats" button
 * whose list box holds every session (newest first). Picking one makes it the active chat.
 */
export default function SessionMenu({ sessions, activeId, chatOnScreen, loading, onSelect, onDelete, deletingId }: SessionMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const active = chatOnScreen ? sessions.find((s) => s.id === activeId) : undefined;

  useEffect(() => {
    if (!open) {
      setConfirmDelete(null);
      return;
    }
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    // Focus the active chat (or the first) so arrow keys work straight away.
    requestAnimationFrame(() => {
      const el = listRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]') ?? listRef.current?.querySelector<HTMLButtonElement>('[role="option"]');
      el?.focus();
    });
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  // Up/Down move between chats; Home/End jump.
  const onListKey = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const items = [...(listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const go = (n: number) => {
      e.preventDefault();
      items[(n + items.length) % items.length]?.focus();
    };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(items.length - 1);
  };

  const pick = (id: number) => {
    setOpen(false);
    onSelect(id);
  };

  return (
    <div ref={wrapRef} className="relative flex min-w-0 flex-1 items-center gap-2">
      {/* The active chat, like a tab. */}
      <span className="flex min-w-0 items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-900 dark:bg-slate-800 dark:text-slate-50">
        <ChatsIcon className="h-4 w-4 flex-shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
        <span className="truncate" title={active?.title ?? undefined}>
          {!chatOnScreen ? 'No chat open' : active ? (active.title ?? 'Untitled chat') : 'New chat'}
        </span>
      </span>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="previous-chats"
        disabled={loading && sessions.length === 0}
        className={`flex flex-shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50 ${
          open ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-50' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50'
        }`}
      >
        <ClockCounterClockwiseIcon className="h-4 w-4" aria-hidden="true" />
        Previous chats
        {sessions.length > 0 && <span className="font-tabular rounded-full bg-slate-200 px-1.5 text-[11px] text-slate-700 dark:bg-slate-700 dark:text-slate-200">{sessions.length}</span>}
        <CaretDownIcon className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="animate-dialog-in absolute left-0 top-full z-30 mt-1.5 w-[min(24rem,calc(100vw-2rem))] origin-top-left overflow-hidden rounded-xl border border-slate-900/[0.08] bg-white shadow-lift dark:border-white/10 dark:bg-slate-900 dark:shadow-lift-dark">
          <p className="border-b border-slate-900/[0.06] px-3 py-2 text-xs font-medium text-slate-500 dark:border-white/10 dark:text-slate-400">Previous chats</p>
          {sessions.length === 0 ? (
            <p className="px-3 py-4 text-sm text-slate-500 dark:text-slate-400">No previous chats yet. Ask something to start one.</p>
          ) : (
            <ul id="previous-chats" ref={listRef} role="listbox" aria-label="Previous chats" onKeyDown={onListKey} className="max-h-80 overflow-y-auto p-1">
              {sessions.map((s) => {
                const selected = chatOnScreen && s.id === activeId;
                const confirming = confirmDelete === s.id;
                return (
                  <li key={s.id} className="group relative flex items-center rounded-lg transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-slate-800">
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => pick(s.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-2 pl-2.5 pr-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
                    >
                      <span className={`flex h-4 w-4 flex-shrink-0 items-center justify-center ${selected ? 'text-brand-600 dark:text-brand-400' : 'text-transparent'}`} aria-hidden="true">
                        <CheckIcon weight="bold" className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm ${selected ? 'font-medium text-slate-900 dark:text-slate-50' : 'text-slate-700 dark:text-slate-200'}`}>{s.title ?? 'Untitled chat'}</span>
                        <span className="font-tabular block text-xs text-slate-500 dark:text-slate-400">{timeAgo(s.lastActivityAt)}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirming) return setConfirmDelete(s.id);
                        setConfirmDelete(null);
                        onDelete(s.id);
                      }}
                      onBlur={() => setConfirmDelete((c) => (c === s.id ? null : c))}
                      disabled={deletingId === s.id}
                      aria-label={confirming ? `Confirm delete ${s.title ?? 'chat'}` : `Delete ${s.title ?? 'chat'}`}
                      className={`mr-1.5 flex h-7 flex-shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-medium transition-[opacity,background-color,color] duration-150 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50 ${
                        confirming ? 'bg-red-600 text-white opacity-100 hover:bg-red-700' : 'text-slate-400 opacity-0 hover:bg-white hover:text-slate-700 group-hover:opacity-100 dark:hover:bg-slate-700 dark:hover:text-slate-100'
                      }`}
                    >
                      {deletingId === s.id ? 'Deleting…' : confirming ? 'Delete?' : <XIcon className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
