import React from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useMutationState, useQueryClient } from '@tanstack/react-query';
import TagChip, { TagSkeleton } from '../../../components/tags/TagChip';
import { useTagColors } from '../../../lib/api/tags';
import { ArchiveIcon, ArrowClockwiseIcon, ArrowSquareOutIcon, ArrowUUpLeftIcon, CheckIcon, MagnifyingGlassIcon, StarIcon, TrashIcon, TrayIcon } from '@phosphor-icons/react';
import SnoozeMenu from './SnoozeMenu';
import { useInfiniteThreads } from '../../../lib/api/threads';
import { accountTheme } from '../../../lib/accountTheme';
import { useViewConfig } from '../../../lib/viewConfig';
import type { EmailThread, ThreadAction, ThreadFilter, ThreadView } from '../../../types/threads';

interface ThreadListProps {
  /** null = all accounts (cross-account search). */
  accountId: number | null;
  selectedThreadId: number | null;
  onSelectThread: (threadId: number) => void;
  categoryId?: number | null;
  /** Folder view and search filters; omitted on the AI mailbox. */
  filters?: Omit<ThreadFilter, 'accountId' | 'categoryId'>;
  /** Multi-select checkboxes (bulk toolbar lives in the page). */
  checkedIds?: Set<number>;
  onToggleChecked?: (threadId: number) => void;
  /** Hover quick actions on each row. */
  onRowAction?: (threadId: number, action: ThreadAction, until?: Date) => void;
}

const EMPTY_COPY: Record<ThreadView, { title: string; body: string }> = {
  inbox: { title: 'Inbox zero', body: 'Nothing waiting. New mail shows up here on its own.' },
  starred: { title: 'No starred conversations', body: 'Star a conversation to keep it close.' },
  snoozed: { title: 'Nothing snoozed', body: 'Snoozed conversations come back to your inbox at the time you pick.' },
  archive: { title: 'Nothing archived', body: 'Archived conversations leave your inbox but stay searchable.' },
  sent: { title: 'No sent mail yet', body: 'Messages you send from here appear in this list.' },
  trash: { title: 'Trash is empty', body: 'Deleted conversations are listed here.' },
};

function ThreadSkeleton({ height }: { height: number }) {
  return (
    <div
      className="animate-skeleton flex items-start gap-3 rounded-lg bg-slate-50 px-3 py-3 dark:bg-slate-800/60"
      style={{ height }}
      aria-hidden="true"
    >
      <div className="h-8 w-8 flex-shrink-0 rounded-full bg-slate-200 dark:bg-slate-700" />
      <div className="min-w-0 flex-1 space-y-2 pt-0.5">
        <div className="h-3 w-2/5 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="h-3 w-3/4 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-700" />
      </div>
    </div>
  );
}

export default function ThreadList({
  accountId,
  selectedThreadId,
  onSelectThread,
  categoryId,
  filters = {},
  checkedIds,
  onToggleChecked,
  onRowAction,
}: ThreadListProps) {
  const selectable = Boolean(onToggleChecked);
  const selectionMode = (checkedIds?.size ?? 0) > 0;
  const searching = Boolean(filters.q || filters.from || filters.unread || filters.hasAttachments || filters.after || filters.before || filters.tag);
  const queryClient = useQueryClient();
  const tagColors = useTagColors();
  // Threads whose tags the AI is picking right now (opened in the side panel): their row shows a tag skeleton.
  const tagging = new Set(useMutationState({ filters: { mutationKey: ['classify'], status: 'pending' }, select: (m) => m.state.variables as number }));
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteThreads({
    accountId: accountId || undefined,
    categoryId: categoryId || undefined,
    ...filters,
  });
  const threads = React.useMemo(
    () => data?.pages.flatMap((p) => p.threads) ?? [],
    [data],
  );
  // One hue per account: every row in this (account-filtered) list shares it.
  const theme = accountTheme(accountId ?? 0);
  // Mole Chat knobs (defaults keep today's look).
  const viewConfig = useViewConfig();
  const compact = viewConfig.density === 'compact';
  const showAvatars = viewConfig.mailbox.showAvatars;
  const previewLines = viewConfig.mailbox.previewLines;
  // Row height must fit the tallest possible content: compact rows are
  // shorter, two-line previews are taller. The virtualizer positions rows
  // absolutely, so a wrong estimate makes text bleed into the next row.
  // Content math (text-sm/20px lines): sender 20 + subject 20 + snippet
  // 20/line + 2x mt-0.5 (4px) + vertical padding (comfortable 24, compact 12).
  const estimatedRowHeight =
    previewLines === 2 ? (compact ? 96 : 108) : compact ? 76 : 88;

  // Virtualization for performance with large lists. Overscan 12 keeps fast
  // scrolls covered without blank flashes (rows are ~90px, so ~1000px each way).
  const parentRef = React.useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: threads.length + (hasNextPage ? 1 : 0),
    getScrollElement: () => parentRef.current,
    estimateSize: () => estimatedRowHeight,
    overscan: 12,
  });

  // Infinite scroll: when the sentinel row (last virtual item) appears,
  // load the next page. Guarded so slow pages can't double-fire.
  const virtualItems = rowVirtualizer.getVirtualItems();
  React.useEffect(() => {
    const last = virtualItems[virtualItems.length - 1];
    if (last && last.index >= threads.length - 1 && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [virtualItems, threads.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Warm the detail cache on hover/focus so the panel opens instantly
  // instead of spinning. Cheap: one GET per thread, deduped by the cache.
  const prefetchThread = (thread: EmailThread) => {
    void queryClient.prefetchQuery({
      queryKey: ['thread', thread.id, accountId ?? null],
      staleTime: 15_000,
    });
  };

  const handleThreadClick = (thread: EmailThread) => {
    // Selecting opens the side panel; the detail fetch marks it read locally.
    // Provider (Gmail) state is only touched via the explicit
    // "Mark read in mail" option in the panel.
    onSelectThread(thread.id);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
  };

  if (isLoading) {
    return (
      <div className="flex-1 space-y-2 overflow-hidden p-3" aria-busy="true" aria-label="Loading threads…">
        {Array.from({ length: 8 }).map((_, i) => (
          <ThreadSkeleton key={i} height={estimatedRowHeight} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-1 items-center justify-center py-12">
        <div className="text-center" role="alert">
          <TrayIcon weight="regular" className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          <h3 className="mt-4 text-sm font-medium text-slate-900 dark:text-slate-100">
            Couldn’t load your inbox
          </h3>
          <p className="mt-1.5 max-w-xs text-sm leading-6 text-slate-500 dark:text-slate-400">
            {error instanceof Error ? error.message : 'Check your connection and try again.'}
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="btn-primary mx-auto mt-5 w-auto px-4"
          >
            <ArrowClockwiseIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (threads.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center py-12">
        <div className="text-center">
          {searching ? (
            <MagnifyingGlassIcon weight="regular" className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          ) : (
            <TrayIcon weight="regular" className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          )}
          <h3 className="mt-4 text-sm font-medium text-slate-900 dark:text-slate-100">
            {searching ? 'No matches' : (filters.view ? EMPTY_COPY[filters.view].title : 'No threads')}
          </h3>
          <p className="mt-1.5 max-w-xs text-sm leading-6 text-slate-500 dark:text-slate-400">
            {searching
              ? 'Nothing matches those words and filters. Try fewer filters or a different word.'
              : (filters.view ? EMPTY_COPY[filters.view].body : 'Mail from your connected accounts appears here.')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={parentRef} className="h-full overflow-y-auto" aria-busy={isFetchingNextPage}>
      <div
        style={{
          height: `${rowVirtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualItems.map((virtualRow: any) => {
          // Sentinel row: reserves space for the next page + shows progress.
          if (virtualRow.index >= threads.length) {
            return (
              <div
                key={virtualRow.key}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className="flex items-center justify-center px-2"
                role="status"
              >
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600 dark:border-slate-700" aria-hidden="true" />
                <span className="sr-only">Loading more threads…</span>
              </div>
            );
          }
          const thread = threads[virtualRow.index];
          const isSelected = selectedThreadId === thread.id;

          // Rows deliberately stay flat plates, NOT the <Bezel> treatment:
          // this list is virtualized and can hold hundreds of rows, so a
          // nested tray+plate per row would triple the node count and cost
          // meaningful paint time on scroll. The row hover is a background
          // shift plus a hairline edge, same idea at list density.
          const isChecked = checkedIds?.has(thread.id) ?? false;
          const snoozed = thread.snoozedUntil && new Date(thread.snoozedUntil).getTime() > Date.now();
          const inTrash = filters.view === 'trash';
          const quick = 'flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors duration-150 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-50';

          return (
            <div
              key={virtualRow.key}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
              }}
              className="px-2.5"
            >
              <div className="group relative h-full">
              <button
                type="button"
                onClick={() => handleThreadClick(thread)}
                onMouseEnter={() => prefetchThread(thread)}
                onFocus={() => prefetchThread(thread)}
                title={thread.matchScore != null ? `${thread.subject} · ${thread.matchScore}% match` : thread.subject}
                className={`flex h-full w-full cursor-pointer items-start gap-3 overflow-hidden rounded-lg px-3 ${compact ? 'py-1.5' : 'py-3'} text-left transition-colors duration-150 ease-[var(--ease-spring)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  isChecked
                    ? 'bg-brand-50 dark:bg-brand-500/10'
                    : isSelected
                      ? 'bg-slate-100 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] dark:bg-slate-800 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                {selectable && !showAvatars && <span className="w-5 flex-shrink-0" aria-hidden="true" />}
                {showAvatars && (
                  <div
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${theme.avatar}`}
                  >
                    <span className={`text-sm font-medium ${theme.avatarText}`}>
                      {thread.from[0]?.name?.charAt(0) || thread.from[0]?.address?.charAt(0) || 'U'}
                    </span>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`min-w-0 flex-1 truncate text-sm ${thread.isRead ? 'text-slate-600 dark:text-slate-300' : 'font-medium text-slate-900 dark:text-slate-100'}`}
                    >
                      {thread.isStarred && (
                        <StarIcon weight="fill" className="-mt-0.5 mr-1 inline h-3.5 w-3.5 text-amber-500" aria-label="Starred" />
                      )}
                      {thread.from[0]?.name || thread.from[0]?.address}
                    </p>
                    {thread.aiLabels.length === 0 && tagging.has(thread.id) ? (
                      <span className="flex-shrink-0">
                        <TagSkeleton count={2} />
                      </span>
                    ) : (
                      thread.aiLabels.length > 0 && (
                        <div className="flex flex-shrink-0 items-center gap-1 overflow-hidden" aria-label={`Tags: ${thread.aiLabels.join(', ')}`}>
                          {thread.aiLabels.slice(0, 2).map((label) => (
                            <TagChip key={label} name={label} color={tagColors.get(label)} className="animate-msg-in" />
                          ))}
                          {thread.aiLabels.length > 2 && (
                            <span className="font-tabular text-[11px] text-slate-500 dark:text-slate-400" title={thread.aiLabels.slice(2).join(', ')}>
                              +{thread.aiLabels.length - 2}
                            </span>
                          )}
                        </div>
                      )
                    )}
                    {thread.hasRestricted && (
                      <span
                        title="Includes a restricted contact, excluded from AI features"
                        className="flex-shrink-0 whitespace-nowrap font-mono text-xs text-slate-500 dark:text-slate-400"
                      >
                        Restricted
                      </span>
                    )}
                    <div className="flex flex-shrink-0 items-center gap-1.5">
                      {!thread.isRead && thread.unreadCount > 1 && (
                        <span className="font-tabular font-mono text-xs text-slate-600 dark:text-slate-300">
                          {thread.unreadCount} new
                        </span>
                      )}
                      <p className="font-tabular font-mono text-xs text-slate-500 dark:text-slate-400">
                        {snoozed
                          ? `Back ${new Date(thread.snoozedUntil as string).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`
                          : formatDate(thread.date)}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`mt-0.5 truncate text-sm ${thread.isRead ? 'text-slate-500 dark:text-slate-400' : 'font-medium text-slate-700 dark:text-slate-200'}`}
                  >
                    {thread.subject}
                  </p>
                  <p
                    className={`mt-0.5 text-sm text-slate-500 dark:text-slate-400 ${previewLines === 2 ? 'line-clamp-2' : 'truncate'}`}
                  >
                    {thread.snippet}
                  </p>
                </div>
                {!thread.isRead && (
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${theme.dot}`}
                    aria-hidden="true"
                  />
                )}
              </button>

              {selectable && (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  aria-label={`Select ${thread.subject}`}
                  onClick={() => onToggleChecked?.(thread.id)}
                  className={`absolute ${compact ? 'top-1.5' : 'top-3'} left-3 flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                    showAvatars
                      ? `bg-white transition-opacity duration-150 dark:bg-slate-900 ${isChecked || selectionMode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100'}`
                      : ''
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors duration-150 ${
                      isChecked
                        ? 'border-brand-600 bg-brand-600 text-white dark:border-brand-400 dark:bg-brand-400 dark:text-slate-950'
                        : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                    }`}
                  >
                    {isChecked && <CheckIcon weight="bold" className="h-3.5 w-3.5" aria-hidden="true" />}
                  </span>
                </button>
              )}

              {((onRowAction && !selectionMode) || thread.externalUrl) && (
                <div
                  className="absolute right-3 top-2 hidden items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 shadow-sm ring-1 ring-slate-900/[0.06] group-focus-within:flex group-hover:flex dark:bg-slate-800 dark:ring-white/10"
                  role="group"
                  aria-label="Quick actions"
                >
                  {thread.externalUrl && (
                    <a
                      href={thread.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={quick}
                      aria-label="Open in Gmail"
                      title="Open in Gmail"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ArrowSquareOutIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  {!onRowAction || selectionMode ? null : inTrash ? (
                    <button type="button" className={quick} onClick={() => onRowAction(thread.id, 'restore')} aria-label="Restore" title="Restore">
                      <ArrowUUpLeftIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <>
                      {filters.view === 'archive' ? (
                        <button type="button" className={quick} onClick={() => onRowAction(thread.id, 'unarchive')} aria-label="Move to inbox" title="Move to inbox">
                          <ArrowUUpLeftIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : (
                        <button type="button" className={quick} onClick={() => onRowAction(thread.id, 'archive')} aria-label="Archive" title="Archive">
                          <ArchiveIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                      <button type="button" className={quick} onClick={() => onRowAction(thread.id, 'trash')} aria-label="Delete" title="Delete">
                        <TrashIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={quick}
                        onClick={() => onRowAction(thread.id, thread.isStarred ? 'unstar' : 'star')}
                        aria-label={thread.isStarred ? 'Unstar' : 'Star'}
                        aria-pressed={thread.isStarred}
                        title={thread.isStarred ? 'Unstar' : 'Star'}
                      >
                        <StarIcon weight={thread.isStarred ? 'fill' : 'regular'} className={`h-4 w-4 ${thread.isStarred ? 'text-amber-500' : ''}`} aria-hidden="true" />
                      </button>
                      <SnoozeMenu iconOnly onSnooze={(at) => onRowAction(thread.id, 'snooze', at)} />
                    </>
                  )}
                </div>
              )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}