import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '@phosphor-icons/react';
import { useAccounts } from '../../lib/api/accounts';
import { useBrief } from '../../lib/api/brief';
import { useViewConfig } from '../../lib/viewConfig';
import Reveal from '../../components/motion/Reveal';
import SidePanel from '../../components/ui/SidePanel';
import ThreadChatView from '../mailbox/components/ThreadChatView';

interface StatProps {
  value: number | string;
  label: string;
}

function StatCard({ value, label }: StatProps) {
  return (
    <div className="card h-full p-5">
      {/* .font-tabular keeps the number from shifting when a two-digit
          count replaces a one-digit one. */}
      <p className="font-tabular text-3xl font-medium leading-none text-slate-900 dark:text-slate-50">{value}</p>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { data: accounts = [], isLoading } = useAccounts();
  const { data: brief, isLoading: briefLoading, isError: briefError, error: briefFetchError, refetch: refetchBrief } = useBrief(accounts.length > 0);
  const showBrief = useViewConfig().dashboard.showBrief;
  // Brief items open the thread in a panel right here; no page change.
  const [openThread, setOpenThread] = useState<{ threadId: number; accountId: number } | null>(null);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Reveal>
        <h1 className="text-3xl font-medium leading-[1.15] text-slate-900 text-balance dark:text-slate-50">
          Overview
        </h1>
        <p className="mt-2 max-w-[52ch] text-base leading-7 text-slate-600 dark:text-slate-400">
          Where things stand across your inbox.
        </p>
      </Reveal>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-5">
        <div className="sm:col-span-3">
          <StatCard value={isLoading ? '—' : accounts.length} label="Connected accounts" />
        </div>
        <div className="sm:col-span-2">
          <StatCard value={briefLoading ? '—' : (brief?.stats.unreadTotal ?? '—')} label="Unread messages" />
        </div>
      </div>

      {accounts.length > 0 && showBrief && (
        <section className="card mt-4 overflow-hidden">
          <div className="px-6 py-4">
            <h2 className="text-base font-medium text-slate-900 dark:text-slate-50">Morning brief</h2>
          </div>

          <div className="border-t border-slate-900/[0.08] dark:border-white/10">
            {briefLoading ? (
              <div className="space-y-2 px-6 py-5" aria-busy="true" aria-label="Loading brief…">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="animate-skeleton h-12 rounded-lg bg-slate-100 dark:bg-slate-800" aria-hidden="true" />
                ))}
              </div>
            ) : briefError ? (
              <div className="m-4 rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-800" role="alert">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {briefFetchError instanceof Error ? briefFetchError.message : "Couldn't load your brief"}
                </p>
                <button
                  type="button"
                  onClick={() => void refetchBrief()}
                  className="link-action mt-1 text-sm text-brand-700 dark:text-brand-300"
                >
                  Try again
                </button>
              </div>
            ) : brief && brief.items.length > 0 ? (
              <>
                <p className="px-6 pt-4 text-sm text-slate-600 dark:text-slate-300">{brief.headline}</p>
                <ul className="mt-2 divide-y divide-slate-900/[0.06] px-2 dark:divide-white/[0.07]">
                  {brief.items.map((item) => (
                    <li key={item.threadId}>
                      <button
                        type="button"
                        onClick={() => setOpenThread({ threadId: item.threadId, accountId: item.accountId })}
                        className="row-hover flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-slate-800"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-50">{item.subject}</p>
                          <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">{item.line}</p>
                        </div>
                        {item.unreadCount > 0 && (
                          <span className="font-tabular flex-shrink-0 font-mono text-xs text-slate-600 dark:text-slate-300">
                            {item.unreadCount} unread
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="font-tabular px-6 pb-4 pt-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {brief.stats.needsReply} awaiting your reply · {brief.stats.threadCount} threads
                </p>
              </>
            ) : (
              <p className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">
                {brief?.headline ?? 'All clear. Nothing unread.'}
              </p>
            )}
          </div>
        </section>
      )}

      <section className="mt-4 flex flex-col items-start gap-4 border-t border-slate-900/[0.08] pt-6 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
        {accounts.length === 0 ? (
          <>
            <div>
              <h2 className="text-base font-medium text-slate-900 dark:text-slate-50">Connect your first account</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Bring Gmail and Outlook into one chat-like inbox.
              </p>
            </div>
            <Link to="/app/accounts" className="btn-primary w-auto px-4">
              Connect an account
              <ArrowRightIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
            </Link>
          </>
        ) : (
          <>
            <div>
              <h2 className="text-base font-medium text-slate-900 dark:text-slate-50">Your mailbox</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Every connected account in one thread view.
              </p>
            </div>
            <Link to="/app/mailbox" className="btn-primary w-auto px-4">
              Go to mailbox
              <ArrowRightIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
            </Link>
          </>
        )}
      </section>

      {openThread && (
        <SidePanel label="Thread" onClose={() => setOpenThread(null)}>
          {(close) => (
            <ThreadChatView threadId={openThread.threadId} accountId={openThread.accountId} onClose={close} />
          )}
        </SidePanel>
      )}
    </div>
  );
}
