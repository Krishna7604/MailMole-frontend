import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowSquareOutIcon, PauseIcon, PlayIcon, TrashIcon } from '@phosphor-icons/react';
import { mailboxLink, useDeleteTracker, useExcludeThread, useMarkTrackerViewed, useTracker, useUpdateTracker } from '../../lib/api/trackers';
import type { ExtractedData, TrackerFilter, TrackerThreadRow } from '../../lib/api/trackers';
import { timeAgo } from '../../lib/accountHealth';
import { useToastStore } from '../../store/useToastStore';
import TagChip from '../../components/tags/TagChip';
import { useTagColors } from '../../lib/api/tags';

const filterChips = (f: TrackerFilter): string[] =>
  [
    f.q && `“${f.q}”`,
    f.from && `from ${f.from}`,
    ...(f.keywords ?? []).map((k) => `“${k}”`),
    ...(f.senders ?? []).map((x) => `from ${x}`),
    f.after && `after ${f.after}`,
    f.before && `before ${f.before}`,
    f.label && `label ${f.label}`,
  ].filter((c): c is string => Boolean(c));

function dataChips(d: ExtractedData | null): string[] {
  if (!d) return [];
  const out: string[] = [];
  if (d.amount !== undefined && d.currency) out.push(`${d.direction === 'in' ? '+' : ''}${d.currency} ${d.amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`);
  if (d.due) out.push(`Due ${d.due}`);
  if (d.note) out.push(d.note);
  return out;
}

interface TrackerViewProps {
  trackerId: number;
  onOpenThread: (id: number) => void;
  onDeleted: () => void;
}

/** One tracker's tab: summary line, what was pulled out, and the mails (uncheck to exclude one). */
export default function TrackerView({ trackerId, onOpenThread, onDeleted }: TrackerViewProps) {
  const { data, isLoading, isError, refetch } = useTracker(trackerId);
  const markViewed = useMarkTrackerViewed();
  const update = useUpdateTracker();
  const remove = useDeleteTracker();
  const exclude = useExcludeThread();
  const show = useToastStore((s) => s.show);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const tagColors = useTagColors();

  // Opening the tab reads the "new" badge away.
  useEffect(() => {
    markViewed.mutate(trackerId);
    setConfirmDelete(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackerId]);

  if (isLoading) return <div className="space-y-3 p-5" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-skeleton rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>;
  if (isError || !data) {
    return (
      <p className="p-5 text-sm text-red-700 dark:text-red-400" role="alert">
        Couldn’t load this tracker. <button type="button" className="link-action underline" onClick={() => void refetch()}>Try again</button>
      </p>
    );
  }
  const { tracker, summary, threads } = data;
  const paused = tracker.status === 'PAUSED';

  const uncheck = (row: TrackerThreadRow) =>
    exclude.mutate(
      { id: tracker.id, threadId: row.threadId, excluded: true },
      {
        onSuccess: () =>
          show({
            message: 'Removed from this tracker.',
            action: { label: 'Undo', run: () => exclude.mutate({ id: tracker.id, threadId: row.threadId, excluded: false }) },
          }),
      },
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="border-b border-slate-900/[0.08] px-5 py-4 dark:border-white/10">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-medium text-slate-900 dark:text-slate-50">{tracker.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {filterChips(tracker.filter).map((c) => (
                <span key={c} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{c}</span>
              ))}
              {[...(tracker.filter.tag ? [tracker.filter.tag] : []), ...(tracker.filter.topics ?? [])].map((t) => (
                <TagChip key={t} name={t} color={tagColors.get(t)} />
              ))}
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {tracker.expired ? 'Ended' : paused ? 'Paused' : tracker.endsAt ? `Ends ${new Date(tracker.endsAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : 'Tracking forever'}
              </span>
            </div>
          </div>
          <div className="flex flex-shrink-0 items-center gap-1">
            <Link to={mailboxLink(tracker.filter)} className="chip flex items-center gap-1.5 text-slate-600 transition-[background-color,transform] duration-150 hover:bg-slate-100 active:scale-[0.97] dark:text-slate-300 dark:hover:bg-slate-800">
              <ArrowSquareOutIcon className="h-4 w-4" aria-hidden="true" /> Open in Mailbox
            </Link>
            {!tracker.expired && (
              <button
                type="button"
                onClick={() => update.mutate({ id: tracker.id, patch: { status: paused ? 'ACTIVE' : 'PAUSED' } })}
                aria-label={paused ? 'Resume tracking' : 'Pause tracking'}
                title={paused ? 'Resume' : 'Pause'}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-[background-color,transform] duration-150 hover:bg-slate-100 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                {paused ? <PlayIcon className="h-4 w-4" aria-hidden="true" /> : <PauseIcon className="h-4 w-4" aria-hidden="true" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => (confirmDelete ? remove.mutate(tracker.id, { onSuccess: onDeleted }) : setConfirmDelete(true))}
              onBlur={() => setConfirmDelete(false)}
              aria-label={confirmDelete ? 'Confirm delete tracker' : 'Delete tracker'}
              title={confirmDelete ? 'Click again to delete (your mail stays)' : 'Delete tracker'}
              className={`flex h-8 items-center justify-center gap-1 rounded-lg px-2 text-xs transition-[background-color,color,width] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${confirmDelete ? 'bg-red-600 text-white' : 'w-8 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`}
            >
              <TrashIcon className="h-4 w-4" aria-hidden="true" />
              {confirmDelete && 'Delete?'}
            </button>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-800 dark:text-slate-100" aria-live="polite">{summary.line}</p>
      </div>

      {threads.length === 0 ? (
        <p className="m-5 rounded-xl border border-dashed border-slate-900/[0.1] px-4 py-6 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
          Nothing matches yet. Mail that arrives later will appear here by itself.
        </p>
      ) : (
        <ul className="divide-y divide-slate-900/[0.06] dark:divide-white/10">
          {threads.map((row) => {
            return (
              <li key={row.threadId} className="group/row animate-msg-in flex items-start gap-3 px-5 py-3 transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                <input
                  type="checkbox"
                  checked
                  onChange={() => uncheck(row)}
                  aria-label={`Keep “${row.subject}” in this tracker (uncheck to remove)`}
                  title="Uncheck to remove from this tracker"
                  className="mt-1 h-4 w-4 flex-shrink-0 rounded border-slate-300 accent-[var(--color-brand-600)]"
                />
                <button type="button" onClick={() => onOpenThread(row.threadId)} className="min-w-0 flex-1 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                  <div className="flex items-baseline gap-2">
                    <span className={`truncate text-sm ${row.unread ? 'font-semibold' : 'font-medium'} text-slate-900 dark:text-slate-50`}>{row.from}</span>
                    <span className="font-tabular flex-shrink-0 text-xs text-slate-500 dark:text-slate-400">{timeAgo(row.lastActivityAt)}</span>
                  </div>
                  <p className="truncate text-sm text-slate-800 dark:text-slate-100">{row.subject}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{row.snippet}</p>
                  {dataChips(row.data).length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {dataChips(row.data).map((c) => (
                        <span key={c} className="font-tabular rounded-md bg-brand-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-700 dark:bg-brand-400/15 dark:text-brand-300">{c}</span>
                      ))}
                    </div>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {summary.total > threads.length && (
        <p className="px-5 pb-4 text-xs text-slate-500 dark:text-slate-400">
          Showing the newest {threads.length} of {summary.total}. <Link to={mailboxLink(tracker.filter)} className="link-action underline">Open them all in the Mailbox</Link>
        </p>
      )}
    </div>
  );
}
