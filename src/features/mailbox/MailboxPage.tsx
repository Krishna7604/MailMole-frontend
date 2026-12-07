import { useEffect, useMemo, useRef, useState } from 'react';
import TagFilterBar from '../../components/tags/TagFilterBar';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArchiveIcon,
  ArrowClockwiseIcon,
  ArrowUUpLeftIcon,
  EnvelopeOpenIcon,
  EnvelopeSimpleIcon,
  FunnelSimpleIcon,
  MagnifyingGlassIcon,
  StarIcon,
  TargetIcon,
  TrashIcon,
  TrayIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useAccounts } from '../../lib/api/accounts';
import { useTriggerBackfill } from '../../lib/api/sync';
import { useRealtimeStatus } from '../../lib/ws/socket';
import { accountTheme } from '../../lib/accountTheme';
import { PROVIDER_LABELS } from '../../lib/providers';
import { accountHealth } from '../../lib/accountHealth';
import type { ThreadAction, ThreadFilter, ThreadView } from '../../types/threads';
import SnoozeMenu from './components/SnoozeMenu';
import useThreadActions from './hooks/useThreadActions';
import ThreadList from './components/ThreadList';
import SidePanel from '../../components/ui/SidePanel';
import ThreadChatView from './components/ThreadChatView';
import TrackDialog from '../trackers/TrackDialog';

const VIEWS: { id: ThreadView; label: string }[] = [
  { id: 'inbox', label: 'Inbox' },
  { id: 'starred', label: 'Starred' },
  { id: 'snoozed', label: 'Snoozed' },
  { id: 'archive', label: 'Archive' },
  { id: 'sent', label: 'Sent' },
  { id: 'trash', label: 'Trash' },
];

const dayStart = (v: string) => new Date(`${v}T00:00:00`).toISOString();
const dayEnd = (v: string) => new Date(`${v}T23:59:59.999`).toISOString();

export default function MailboxPage() {
  const { data: accounts = [], isLoading: accountsLoading } = useAccounts();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [tracking, setTracking] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<number | null>(null);
  const { mutate: refetch, isPending: isSyncing } = useTriggerBackfill();
  const [view, setView] = useState<ThreadView>('inbox');
  // "Show more" and tracker links arrive as ?q=&from=&after=&before=.
  const [searchText, setSearchText] = useState(() => searchParams.get('q') ?? '');
  const [q, setQ] = useState(() => (searchParams.get('q') ?? '').trim());
  const [filtersOpen, setFiltersOpen] = useState(() => Boolean(searchParams.get('from') || searchParams.get('after') || searchParams.get('before')));
  const [fromFilter, setFromFilter] = useState(() => searchParams.get('from') ?? '');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [withAttachments, setWithAttachments] = useState(false);
  const [afterDate, setAfterDate] = useState(() => searchParams.get('after') ?? '');
  const [beforeDate, setBeforeDate] = useState(() => searchParams.get('before') ?? '');
  // One tag (the pill row under the search bar, or ?tag= from a tracker / the assistant).
  const [tagFilter, setTagFilter] = useState<string | null>(() => searchParams.get('tag'));
  const [checked, setChecked] = useState<Set<number>>(new Set());
  // The assistant's search, when arriving from a chat answer's "Show all in Mailbox".
  const [assistantSearch, setAssistantSearch] = useState(() => {
    const list = (k: string) => (searchParams.get(k) ?? '').split(',').map((x) => x.trim()).filter(Boolean);
    const a = { keywords: list('keywords'), senders: list('senders'), topics: list('topics') };
    return a.keywords.length + a.senders.length + a.topics.length > 0 ? a : null;
  });
  const realtimeStatus = useRealtimeStatus((s) => s.status);
  // The row button that opened the panel — focus returns here on close so
  // keyboard users don't lose their place in the list.
  const openerRef = useRef<HTMLElement | null>(null);

  // Typing waits a beat before hitting the server.
  useEffect(() => {
    const t = window.setTimeout(() => setQ(searchText.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchText]);

  const fromTrim = fromFilter.trim();
  // Any search text or filter widens the list to ALL accounts and every folder
  // except trash; the folder tabs only apply while browsing.
  const searching = Boolean(q || fromTrim || unreadOnly || withAttachments || afterDate || beforeDate || assistantSearch || tagFilter);
  const activeFilterCount = [fromTrim, unreadOnly, withAttachments, afterDate, beforeDate].filter(Boolean).length;
  const filters = useMemo<Omit<ThreadFilter, 'accountId' | 'categoryId'>>(
    () => ({
      ...(searching ? {} : { view }),
      q: q || undefined,
      from: fromTrim || undefined,
      unread: unreadOnly || undefined,
      hasAttachments: withAttachments || undefined,
      after: afterDate ? dayStart(afterDate) : undefined,
      before: beforeDate ? dayEnd(beforeDate) : undefined,
      keywords: assistantSearch?.keywords.length ? assistantSearch.keywords : undefined,
      senders: assistantSearch?.senders.length ? assistantSearch.senders : undefined,
      topics: assistantSearch?.topics.length ? assistantSearch.topics : undefined,
      tag: tagFilter ?? undefined,
    }),
    [searching, view, q, fromTrim, unreadOnly, withAttachments, afterDate, beforeDate, assistantSearch, tagFilter],
  );
  const listAccountId = searching ? null : selectedAccountId;
  // Cross-account results open unscoped so every account's messages show.
  const scopeAccountId = searching ? undefined : (selectedAccountId ?? undefined);
  const { run: runAction, isPending: actionPending } = useThreadActions(scopeAccountId);

  // A different list means the old checks no longer point at visible rows.
  useEffect(() => {
    setChecked(new Set());
  }, [view, selectedAccountId, searching, q, tagFilter]);

  const toggleChecked = (id: number) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const rowAction = (id: number, action: ThreadAction, until?: Date) => {
    void runAction([id], action, { until });
  };

  const bulk = async (action: ThreadAction, until?: Date) => {
    const ids = [...checked];
    if (await runAction(ids, action, { until })) setChecked(new Set());
  };

  const clearSearch = () => {
    setSearchText('');
    setQ('');
    setFromFilter('');
    setUnreadOnly(false);
    setWithAttachments(false);
    setAfterDate('');
    setBeforeDate('');
    setAssistantSearch(null);
    setTagFilter(null);
  };

  // Select the first account by default if none selected (effect, not
  // render — setting state during render breaks concurrent rendering).
  useEffect(() => {
    if (!selectedAccountId && accounts.length > 0) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [selectedAccountId, accounts]);

  // Deep link (morning brief): ?thread=<id>&account=<id> opens the panel
  // directly, selecting the right account first. IDs are numeric since the
  // bigint migration — non-numeric params are ignored, never NaN-propagated.
  useEffect(() => {
    const threadParam = searchParams.get('thread');
    const threadId = threadParam !== null ? Number(threadParam) : NaN;
    if (!Number.isInteger(threadId) || accounts.length === 0) return;
    const accountParam = searchParams.get('account');
    const accountId = accountParam !== null ? Number(accountParam) : NaN;
    if (Number.isInteger(accountId) && accounts.some((a) => a.id === accountId)) {
      setSelectedAccountId((prev) => (prev === accountId ? prev : accountId));
    }
    setSelectedThreadId((prev) => (prev === threadId ? prev : threadId));
  }, [searchParams, accounts]);

  const openThread = (threadId: number) => {
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelectedThreadId(threadId);
  };

  const closeThread = () => {
    setSelectedThreadId(null);
    // Return focus to the row that opened the panel (next frame, after it
    // unmounts) — otherwise focus drops to <body>.
    requestAnimationFrame(() => openerRef.current?.focus?.());
  };

  return (
    <>
      <div className="flex h-full flex-col">
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Account selector sidebar */}
          <nav
            aria-label="Accounts"
            className="hidden w-64 flex-col border-r border-slate-900/[0.08] bg-white md:flex dark:border-white/10 dark:bg-slate-900"
          >
            <div className="flex flex-1 flex-col overflow-y-auto pt-5 pb-4">
              <h2 className="px-5 text-xs font-medium text-slate-500 dark:text-slate-400">
                Accounts
              </h2>
              <div className="mt-3 flex-1 space-y-0.5 px-3">
                {accountsLoading && (
                  <div className="space-y-2" aria-busy="true" aria-label="Loading accounts…">
                    {[0, 1].map((i) => (
                      <div
                        key={i}
                        className="animate-skeleton flex items-center gap-3 rounded-lg px-3 py-2"
                        aria-hidden="true"
                      >
                        <div className="h-7 w-7 rounded-full bg-slate-200 dark:bg-slate-700" />
                        <div className="h-3 flex-1 rounded-full bg-slate-200 dark:bg-slate-700" />
                      </div>
                    ))}
                  </div>
                )}

                {accounts.map((account) => {
                  const isActive = selectedAccountId === account.id;
                  return (
                    <button
                      key={account.id}
                      onClick={() => {
                        setSelectedAccountId(account.id);
                        setSelectedThreadId(null); // Reset thread selection when changing accounts
                      }}
                      aria-current={isActive ? 'true' : undefined}
                      className={`group relative w-full overflow-hidden rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors duration-150 ease-[var(--ease-spring)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                        isActive
                          ? 'bg-slate-100 text-slate-900 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] dark:bg-slate-800 dark:text-slate-50 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2 left-0 w-1 rounded-full bg-brand-600 dark:bg-brand-400"
                        />
                      )}
                      <span className="flex items-center">
                        <span
                          className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${accountTheme(account.id).avatar} `}
                        >
                          <span className={`text-xs font-medium ${accountTheme(account.id).avatarText}`}>
                            {account.emailAddress.charAt(0).toUpperCase()}
                          </span>
                        </span>
                        <span className="ms-3 min-w-0">
                          <span className="block truncate text-sm font-medium">{account.emailAddress}</span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">
                            {PROVIDER_LABELS[account.provider]}
                            {(() => {
                              const h = accountHealth(account);
                              return h.level === 'ok' ? null : (
                                <span className={h.level === 'error' ? 'text-red-700 dark:text-red-300' : 'text-amber-700 dark:text-amber-300'}>
                                  {' · '}
                                  {h.label}
                                </span>
                              );
                            })()}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}

                {accounts.length === 0 && !accountsLoading && (
                  <p className="px-3 py-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                    No accounts connected
                  </p>
                )}
              </div>
            </div>
          </nav>

          {/* Main content area — full-width thread list */}
          <div className="flex flex-1 flex-col overflow-hidden bg-white dark:bg-slate-900">
            {selectedAccountId ? (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex items-center justify-between gap-2 border-b border-slate-900/[0.08] px-5 py-3 dark:border-white/10">
                  <div className="flex min-w-0 items-center gap-3">
                    {/* Mobile account switcher (the rail is desktop-only) */}
                    <label htmlFor="mailbox-account" className="sr-only">
                      Choose account
                    </label>
                    <select
                      id="mailbox-account"
                      value={selectedAccountId ?? ''}
                      onChange={(e) => {
                        setSelectedAccountId(Number(e.target.value));
                        setSelectedThreadId(null);
                      }}
                      className="field max-w-[11rem] truncate !py-2 !text-xs !font-medium md:hidden"
                    >
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.emailAddress}
                        </option>
                      ))}
                    </select>
                    <h2 className="hidden text-base font-medium text-slate-900 sm:block dark:text-slate-100">
                      {searching ? 'Search results' : VIEWS.find((v) => v.id === view)?.label}
                    </h2>
                    <span
                      className="chip bg-transparent ps-1 text-slate-500 dark:text-slate-400"
                      title={
                        realtimeStatus === 'connected'
                          ? 'Live: new mail appears automatically'
                          : 'Reconnecting: new mail may be delayed'
                      }
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${realtimeStatus === 'connected' ? 'bg-green-500' : 'animate-pulse bg-amber-400'}`}
                        aria-hidden="true"
                      />
                      {realtimeStatus === 'connected' ? 'Live' : 'Reconnecting…'}
                    </span>
                  </div>
                  <button
                    onClick={() => selectedAccountId && refetch(selectedAccountId)}
                    disabled={!selectedAccountId || isSyncing}
                    title={isSyncing ? 'Syncing…' : 'Fetch latest mail now'}
                    className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
                  >
                    <ArrowClockwiseIcon
                      weight="regular"
                      className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    {isSyncing ? 'Syncing…' : 'Refetch'}
                  </button>
                </div>
                {/* Folder tabs */}
                <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-900/[0.08] px-4 py-1.5 dark:border-white/10" role="tablist" aria-label="Mail folders">
                  {VIEWS.map((v) => {
                    const active = !searching && view === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          clearSearch();
                          setView(v.id);
                        }}
                        className={`flex-shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                          active
                            ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-50'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-50'
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>

                {/* Search + filters, or the bulk toolbar when rows are checked */}
                {checked.size > 0 ? (
                  <div className="flex flex-wrap items-center gap-1 border-b border-slate-900/[0.08] bg-brand-50 px-4 py-2 dark:border-white/10 dark:bg-brand-500/10" role="toolbar" aria-label="Actions for selected conversations">
                    <span className="mr-2 text-sm font-medium text-slate-900 dark:text-slate-50" aria-live="polite">
                      {checked.size} selected
                    </span>
                    {!searching && view === 'trash' ? (
                      <button type="button" disabled={actionPending} onClick={() => void bulk('restore')} className="chip text-slate-700 hover:bg-white/70 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800">
                        <ArrowUUpLeftIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                        Restore
                      </button>
                    ) : (
                      <>
                        {!searching && view === 'archive' ? (
                          <button type="button" disabled={actionPending} onClick={() => void bulk('unarchive')} className="chip text-slate-700 hover:bg-white/70 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800">
                            <ArrowUUpLeftIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                            Move to inbox
                          </button>
                        ) : (
                          <button type="button" disabled={actionPending} onClick={() => void bulk('archive')} className="chip text-slate-700 hover:bg-white/70 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800">
                            <ArchiveIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                            Archive
                          </button>
                        )}
                        <button type="button" disabled={actionPending} onClick={() => void bulk('trash')} className="chip text-slate-700 hover:bg-white/70 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800">
                          <TrashIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                          Delete
                        </button>
                        <button type="button" disabled={actionPending} onClick={() => void bulk('star')} className="chip text-slate-700 hover:bg-white/70 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800">
                          <StarIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                          Star
                        </button>
                        <SnoozeMenu disabled={actionPending} onSnooze={(at) => void bulk('snooze', at)} align="left" />
                      </>
                    )}
                    <button type="button" disabled={actionPending} onClick={() => void bulk('read')} className="chip text-slate-700 hover:bg-white/70 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800">
                      <EnvelopeOpenIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                      Mark read
                    </button>
                    <button type="button" disabled={actionPending} onClick={() => void bulk('unread')} className="chip text-slate-700 hover:bg-white/70 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800">
                      <EnvelopeSimpleIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                      Mark unread
                    </button>
                    <button type="button" onClick={() => setChecked(new Set())} className="chip ml-auto text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800">
                      <XIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                      Clear
                    </button>
                  </div>
                ) : (
                  <div className="border-b border-slate-900/[0.08] px-4 py-2 dark:border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="relative min-w-0 flex-1">
                        <MagnifyingGlassIcon weight="regular" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                        <input
                          type="search"
                          value={searchText}
                          onChange={(e) => setSearchText(e.target.value)}
                          placeholder="Search all accounts: sender, subject, text"
                          aria-label="Search mail"
                          autoComplete="off"
                          className="field !h-9 !pl-9 !pr-3 !text-sm"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setFiltersOpen((v) => !v)}
                        aria-expanded={filtersOpen}
                        aria-controls="mail-filters"
                        className={`chip flex-shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800 ${activeFilterCount ? 'text-brand-700 dark:text-brand-300' : 'text-slate-500 dark:text-slate-400'}`}
                      >
                        <FunnelSimpleIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                        Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
                      </button>
                      {(q || fromTrim || assistantSearch || tagFilter) && (
                        <button type="button" onClick={() => setTracking(true)} title="Keep this search as a tracker" className="chip flex-shrink-0 border border-brand-600/40 text-brand-700 hover:bg-brand-50 dark:border-brand-400/40 dark:text-brand-300 dark:hover:bg-brand-400/10">
                          <TargetIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                          Track
                        </button>
                      )}
                      {searching && (
                        <button type="button" onClick={clearSearch} className="chip flex-shrink-0 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
                          <XIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                          Clear
                        </button>
                      )}
                    </div>
                    <TagFilterBar value={tagFilter} onChange={setTagFilter} />
                    {assistantSearch && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <span className="text-slate-500 dark:text-slate-400">Matching the assistant’s search:</span>
                        {[...assistantSearch.keywords.map((k) => `“${k}”`), ...assistantSearch.senders.map((x) => `from ${x}`), ...assistantSearch.topics.map((t) => `tag ${t}`)].map((c) => (
                          <span key={c} className="rounded-md bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">{c}</span>
                        ))}
                        <button type="button" onClick={() => setAssistantSearch(null)} className="link-action underline">Remove</button>
                      </div>
                    )}
                    {filtersOpen && (
                      <div id="mail-filters" className="mt-2 grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="filter-from" className="block text-xs text-slate-500 dark:text-slate-400">From</label>
                          <input id="filter-from" value={fromFilter} onChange={(e) => setFromFilter(e.target.value)} placeholder="Name or address" autoComplete="off" className="field mt-1 !h-9 !text-sm" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label htmlFor="filter-after" className="block text-xs text-slate-500 dark:text-slate-400">After</label>
                            <input id="filter-after" type="date" value={afterDate} max={beforeDate || undefined} onChange={(e) => setAfterDate(e.target.value)} className="field mt-1 !h-9 !px-2 !text-sm" />
                          </div>
                          <div>
                            <label htmlFor="filter-before" className="block text-xs text-slate-500 dark:text-slate-400">Before</label>
                            <input id="filter-before" type="date" value={beforeDate} min={afterDate || undefined} onChange={(e) => setBeforeDate(e.target.value)} className="field mt-1 !h-9 !px-2 !text-sm" />
                          </div>
                        </div>
                        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-[var(--color-brand-600)]" />
                          Unread only
                        </label>
                        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                          <input type="checkbox" checked={withAttachments} onChange={(e) => setWithAttachments(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-[var(--color-brand-600)]" />
                          Has attachments
                        </label>
                      </div>
                    )}
                  </div>
                )}

                <ThreadList
                  accountId={listAccountId}
                  selectedThreadId={selectedThreadId}
                  onSelectThread={openThread}
                  filters={filters}
                  checkedIds={checked}
                  onToggleChecked={toggleChecked}
                  onRowAction={rowAction}
                />
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center px-6">
                <div className="text-center">
                  <TrayIcon weight="regular" className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
                  <h3 className="mt-4 text-sm font-medium text-slate-900 dark:text-slate-100">
                    No account selected
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-xs text-sm leading-6 text-slate-500 dark:text-slate-400">
                    Connect an email account to see your mail.
                  </p>
                  <a href="/app/accounts" className="btn-primary mx-auto mt-5 w-auto px-4">
                    Connect account
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Thread side panel: overlays the list on selection */}
      {selectedThreadId && (searching || selectedAccountId) && (
        <SidePanel label="Thread" onClose={closeThread}>
          {(close) => <ThreadChatView threadId={selectedThreadId} accountId={scopeAccountId} onClose={close} />}
        </SidePanel>
      )}
    {tracking && (
        <TrackDialog
          filter={{ q: q || undefined, from: fromTrim || undefined, tag: tagFilter ?? undefined, after: afterDate || undefined, before: beforeDate || undefined, ...(assistantSearch ? { keywords: assistantSearch.keywords, senders: assistantSearch.senders, topics: assistantSearch.topics } : {}) }}
          onClose={() => setTracking(false)}
          onCreated={(t) => {
            setTracking(false);
            navigate(`/app/ai-mailbox?tracker=${t.id}`);
          }}
        />
      )}
    </>
  );
}