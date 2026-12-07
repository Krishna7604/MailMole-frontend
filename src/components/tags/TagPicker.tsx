import { useEffect, useRef, useState } from 'react';
import { CheckIcon, PencilSimpleIcon, PlusIcon, TagIcon } from '@phosphor-icons/react';
import { HttpError } from '../../lib/api/client';
import {
  TAG_COLORS,
  TAG_NAME_PATTERN,
  TAGS_PER_THREAD_MAX,
  tagStyle,
  useCreateTag,
  useDeleteTag,
  useTags,
  useUpdateTag,
} from '../../lib/api/tags';
import type { Tag, TagColor } from '../../lib/api/tags';

interface TagPickerProps {
  /** Tag names on the thread now. */
  selected: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  align?: 'left' | 'right';
}

const tidy = (s: string) => s.trim().replace(/\s+/g, ' ');

/** The backend explains a 409 in words the client drops; say it here instead. */
const tagError = (e: unknown, what: 'create' | 'rename' | 'delete'): string => {
  const status = e instanceof HttpError ? e.status : 0;
  if (status === 409) return what === 'delete' ? 'A tracker uses this tag. Change or delete that tracker first.' : 'You already have a tag with that name.';
  if (status === 400) return what === 'create' ? 'Couldn’t add it. You can have up to 30 tags, and names use letters, numbers, spaces and & \' _ -.' : 'Names use letters, numbers, spaces and & \' _ - (up to 40).';
  return e instanceof Error ? e.message : 'Something went wrong. Try again.';
};

/**
 * "Tags" button with a popover: tick tags on or off for this thread, create a tag by typing
 * its name, and rename, recolor or delete a tag from its pencil button.
 */
export default function TagPicker({ selected, onChange, disabled, align = 'left' }: TagPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { data: tags = [], isLoading } = useTags();
  const create = useCreateTag();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    // Capture + stopPropagation: Escape closes the editor, then the menu, never the side panel.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (editing) setEditing(null);
      else setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open, editing]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setEditing(null);
      setError(null);
    }
  }, [open]);

  const q = tidy(query);
  const shown = q ? tags.filter((t) => t.name.toLowerCase().includes(q.toLowerCase())) : tags;
  const exact = tags.some((t) => t.name.toLowerCase() === q.toLowerCase());
  const full = selected.length >= TAGS_PER_THREAD_MAX;
  const canCreate = q.length > 0 && !exact && TAG_NAME_PATTERN.test(q);

  const toggle = (name: string) => {
    setError(null);
    if (selected.includes(name)) onChange(selected.filter((n) => n !== name));
    else if (!full) onChange([...selected, name]);
  };

  const createAndApply = async () => {
    if (!canCreate) return;
    setError(null);
    try {
      const t = await create.mutateAsync({ name: q });
      setQuery('');
      if (!full) onChange([...selected, t.name]);
    } catch (e) {
      setError(tagError(e, 'create'));
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Edit tags"
        className="chip text-slate-500 transition-[background-color,color,transform] duration-150 hover:bg-slate-100 hover:text-slate-800 active:scale-[0.97] disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
      >
        <TagIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
        {selected.length ? 'Tags' : 'Add tags'}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Tags for this thread"
          className={`animate-dialog-in absolute top-full z-30 mt-1 w-72 origin-top rounded-xl border border-slate-900/[0.08] bg-white shadow-lift dark:border-white/10 dark:bg-slate-900 dark:shadow-lift-dark ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          <div className="border-b border-slate-900/[0.06] p-2 dark:border-white/10">
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (canCreate) void createAndApply();
                  else if (shown.length === 1) toggle(shown[0].name);
                }
              }}
              placeholder="Find or create a tag"
              aria-label="Find or create a tag"
              maxLength={40}
              autoComplete="off"
              className="field !h-8 !px-2.5 !text-sm"
            />
          </div>
          <ul className="max-h-64 overflow-y-auto p-1" aria-label="Your tags">
            {isLoading &&
              [0, 1, 2].map((i) => (
                <li key={i} className="flex items-center gap-2 px-2 py-2" aria-hidden="true">
                  <span className="skeleton-shimmer h-4 w-4 rounded" />
                  <span className="skeleton-shimmer h-3 w-24 rounded" />
                </li>
              ))}
            {shown.map((t) =>
              editing === t.id ? (
                <TagEditor key={t.id} tag={t} onDone={() => setEditing(null)} onRenamed={(from, to) => selected.includes(from) && onChange(selected.map((n) => (n === from ? to : n)))} />
              ) : (
                <li key={t.id} className="group flex items-center rounded-lg transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <button
                    type="button"
                    aria-pressed={selected.includes(t.name)}
                    disabled={!selected.includes(t.name) && full}
                    onClick={() => toggle(t.name)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 disabled:opacity-40 dark:text-slate-100"
                  >
                    <span
                      className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border transition-colors duration-150 ${
                        selected.includes(t.name) ? 'border-brand-600 bg-brand-600 text-white dark:border-brand-400 dark:bg-brand-400 dark:text-slate-950' : 'border-slate-300 dark:border-slate-600'
                      }`}
                      aria-hidden="true"
                    >
                      {selected.includes(t.name) && <CheckIcon weight="bold" className="h-3 w-3" />}
                    </span>
                    <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${tagStyle(t.color).dot}`} aria-hidden="true" />
                    <span className="truncate">{t.name}</span>
                    <span className="font-tabular ml-auto pl-2 text-xs text-slate-400 dark:text-slate-500">{t.count}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setEditing(t.id);
                    }}
                    aria-label={`Edit ${t.name}`}
                    title="Rename, recolor or delete"
                    className="mr-1 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-slate-400 opacity-0 transition-[opacity,background-color] duration-150 hover:bg-white hover:text-slate-700 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 group-hover:opacity-100 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                  >
                    <PencilSimpleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ),
            )}
            {!isLoading && shown.length === 0 && !canCreate && (
              <li className="px-2 py-2 text-sm text-slate-500 dark:text-slate-400">
                {q && !TAG_NAME_PATTERN.test(q) ? 'Use letters, numbers, spaces and & \' _ -' : 'No tags match.'}
              </li>
            )}
            {canCreate && (
              <li>
                <button
                  type="button"
                  onClick={() => void createAndApply()}
                  disabled={create.isPending}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-brand-700 transition-colors duration-150 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 disabled:opacity-60 dark:text-brand-300 dark:hover:bg-brand-400/10"
                >
                  <PlusIcon weight="bold" className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="truncate">{create.isPending ? 'Creating…' : `Create “${q}”`}</span>
                </button>
              </li>
            )}
          </ul>
          {(error || full) && (
            <p className={`border-t border-slate-900/[0.06] px-3 py-2 text-xs dark:border-white/10 ${error ? 'text-red-700 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`} role={error ? 'alert' : undefined}>
              {error ?? `Up to ${TAGS_PER_THREAD_MAX} tags per thread. Untick one to add another.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Inline rename / recolor / delete for one tag. Recolor applies at once; rename on Save. */
function TagEditor({ tag, onDone, onRenamed }: { tag: Tag; onDone: () => void; onRenamed: (from: string, to: string) => void }) {
  const [name, setName] = useState(tag.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const update = useUpdateTag();
  const del = useDeleteTag();
  const n = tidy(name);
  const valid = TAG_NAME_PATTERN.test(n);

  const recolor = (color: TagColor) => {
    setError(null);
    update.mutate({ id: tag.id, color }, { onError: (e) => setError(tagError(e, 'rename')) });
  };

  const save = async () => {
    if (!valid) return;
    if (n === tag.name) return onDone();
    setError(null);
    try {
      await update.mutateAsync({ id: tag.id, name: n });
      onRenamed(tag.name, n);
      onDone();
    } catch (e) {
      setError(tagError(e, 'rename'));
    }
  };

  const remove = async () => {
    if (!confirmDelete) return setConfirmDelete(true);
    setError(null);
    try {
      await del.mutateAsync(tag.id);
      onDone();
    } catch (e) {
      setConfirmDelete(false);
      setError(tagError(e, 'delete'));
    }
  };

  return (
    <li className="animate-msg-in my-1 rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            void save();
          }
        }}
        aria-label="Tag name"
        maxLength={40}
        className="field !h-8 !px-2.5 !text-sm"
      />
      <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tag color">
        {TAG_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={tag.color === c}
            aria-label={c}
            title={c}
            onClick={() => recolor(c)}
            className={`h-5 w-5 rounded-full transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1 ${tagStyle(c).dot} ${
              tag.color === c ? 'ring-2 ring-slate-900 ring-offset-2 ring-offset-slate-50 dark:ring-white dark:ring-offset-slate-800' : ''
            }`}
          />
        ))}
      </div>
      {error && (
        <p className="mt-2 text-xs text-red-700 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
      <div className="mt-2 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => void remove()}
          disabled={del.isPending}
          className={`chip !h-7 !text-xs transition-colors duration-150 disabled:opacity-50 ${confirmDelete ? 'bg-red-600 text-white hover:bg-red-700' : 'text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-400/10'}`}
        >
          {del.isPending ? 'Deleting…' : confirmDelete ? `Delete from ${tag.count} mail${tag.count === 1 ? '' : 's'}?` : 'Delete'}
        </button>
        <span className="flex-1" />
        <button type="button" onClick={onDone} className="chip !h-7 !text-xs text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700">
          Cancel
        </button>
        <button type="button" onClick={() => void save()} disabled={!valid || update.isPending} className="btn-primary !h-7 !w-auto !px-3 !text-xs disabled:opacity-50">
          {update.isPending && n !== tag.name ? 'Saving…' : 'Save'}
        </button>
      </div>
    </li>
  );
}
