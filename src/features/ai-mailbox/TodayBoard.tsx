import { useState } from 'react';
import { ArchiveIcon, ArrowClockwiseIcon, ArrowSquareOutIcon } from '@phosphor-icons/react';
import { useTriage } from '../../lib/api/triage';
import type { TriageItem, TriageSection } from '../../lib/api/triage';
import { timeAgo } from '../../lib/accountHealth';
import SidePanel from '../../components/ui/SidePanel';
import ThreadChatView from '../mailbox/components/ThreadChatView';
import SnoozeMenu from '../mailbox/components/SnoozeMenu';
import useThreadActions from '../mailbox/hooks/useThreadActions';

const SECTIONS: { key: TriageSection; title: string; hint: string; empty: string }[] = [
 { key: 'needsReply', title: 'Needs your reply', hint: 'People asking you something, or unread mail from a person.', empty: 'Nobody is waiting on you.' },
 { key: 'bills', title: 'Bills and money', hint: 'Payments, receipts, bank alerts and renewals, with the amount.', empty: 'No bills or payments in the last 30 days.' },
 { key: 'waiting', title: 'Waiting on others', hint: 'You wrote last and nobody has answered for 3 days.', empty: 'Everyone you wrote to has replied.' },
 { key: 'noise', title: 'Noise', hint: 'Newsletters, promotions and automated mail. Safe to clear.', empty: 'No automated mail piling up.' },
];

export default function TodayBoard() {
 const { data, isLoading, isError, refetch, isFetching } = useTriage();
 const [openId, setOpenId] = useState<number | null>(null);
 const { run, isPending } = useThreadActions();

 const needsAttention = data ? data.sections.needsReply.total + data.sections.bills.total : 0;

 return (
  <>
   <div className="h-full overflow-y-auto bg-white dark:bg-slate-900">
    <div className="mx-auto max-w-3xl px-5 py-6">
     <div className="flex items-start justify-between gap-3">
      <div>
       <h1 className="text-xl font-medium text-slate-900 dark:text-slate-50">Today</h1>
       <p className="mt-1 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
        {isLoading ? 'Sorting your mail…' : data ? (needsAttention === 0 ? 'Nothing needs you right now.' : `${needsAttention} ${needsAttention === 1 ? 'thing needs' : 'things need'} your attention.`) : ''}
       </p>
      </div>
      <div className="flex items-center gap-1.5">
       <button
        type="button"
        onClick={() => void refetch()}
        disabled={isFetching}
        aria-label="Refresh"
        title={data ? `Updated ${timeAgo(data.generatedAt)}` : 'Refresh'}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-60 dark:text-slate-400 dark:hover:bg-slate-800"
       >
        <ArrowClockwiseIcon className={`h-[18px] w-[18px] ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
       </button>
      </div>
     </div>

     {isError && (
      <p className="mt-6 text-sm text-red-700 dark:text-red-400" role="alert">
       Couldn’t sort your mail. <button type="button" className="link-action underline" onClick={() => void refetch()}>Try again</button>
      </p>
     )}

     {isLoading && (
      <div className="mt-6 space-y-3" aria-hidden="true">
       {[0, 1, 2].map((i) => <div key={i} className="h-24 animate-skeleton rounded-xl bg-slate-100 dark:bg-slate-800" />)}
      </div>
     )}

     {data && (
      <div className="mt-6 space-y-8">
       {SECTIONS.map((s) => {
        const sec = data.sections[s.key];
        return (
         <section key={s.key} aria-labelledby={`triage-${s.key}`}>
          <div className="flex items-end justify-between gap-3">
           <div>
            <h2 id={`triage-${s.key}`} className="text-sm font-medium text-slate-900 dark:text-slate-50">
             {s.title} <span className="font-tabular ml-1 text-slate-500 dark:text-slate-400">{sec.total}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{s.hint}</p>
           </div>
           {s.key === 'noise' && data.noiseIds.length > 0 && (
            <button
             type="button"
             disabled={isPending}
             onClick={() => void run(data.noiseIds, 'archive')}
             className="chip flex items-center gap-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
            >
             <ArchiveIcon className="h-4 w-4" aria-hidden="true" /> Archive all {data.noiseIds.length}
            </button>
           )}
          </div>
          {sec.items.length === 0 ? (
           <p className="mt-2 rounded-xl border border-dashed border-slate-900/[0.1] px-4 py-3 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">{s.empty}</p>
          ) : (
           <ul className="mt-2 divide-y divide-slate-900/[0.06] overflow-hidden rounded-xl border border-slate-900/[0.08] dark:divide-white/10 dark:border-white/10">
            {sec.items.map((item) => (
             <Row key={item.threadId} item={item} busy={isPending} onOpen={() => setOpenId(item.threadId)} onArchive={() => void run([item.threadId], 'archive')} onSnooze={(at) => void run([item.threadId], 'snooze', { until: at })} />
            ))}
           </ul>
          )}
          {sec.total > sec.items.length && (
           <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Showing {sec.items.length} of {sec.total}. Clear some to see the rest.</p>
          )}
         </section>
        );
       })}
      </div>
     )}
    </div>
   </div>

   {openId !== null && (
    <SidePanel label="Thread" onClose={() => setOpenId(null)}>
     {(close) => <ThreadChatView threadId={openId} onClose={close} />}
    </SidePanel>
   )}
  </>
 );
}

function Row({ item, busy, onOpen, onArchive, onSnooze }: { item: TriageItem; busy: boolean; onOpen: () => void; onArchive: () => void; onSnooze: (at: Date) => void }) {
 const who = item.fromName?.trim() || item.fromEmail;
 return (
  <li className="group/row relative flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/[0.03]">
   <span className={`mt-2 h-2 w-2 flex-shrink-0 rounded-full ${item.unread ? 'bg-brand-600 dark:bg-brand-400' : 'bg-transparent'}`} aria-label={item.unread ? 'Unread' : undefined} />
   <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-md">
    <div className="flex items-baseline gap-2">
     <span className={`truncate text-sm ${item.unread ? 'font-semibold' : 'font-medium'} text-slate-900 dark:text-slate-50`}>{who}</span>
     <span className="font-tabular flex-shrink-0 text-xs text-slate-500 dark:text-slate-400">{timeAgo(item.lastActivityAt)}</span>
    </div>
    <p className="truncate text-sm text-slate-800 dark:text-slate-100">{item.subject}</p>
    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{item.snippet}</p>
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
     <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{item.reason}</span>
     {item.due && <span className="font-tabular rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">Due {new Date(`${item.due}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>}
     {item.replyBy && <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">Reply by {item.replyBy}</span>}
     {item.amount && <span className="font-tabular rounded-md bg-brand-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-700 dark:bg-brand-400/15 dark:text-brand-300">{item.amount}</span>}
    </div>
   </button>
   <div className="flex flex-shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100">
    {item.unsubscribeUrl && (
     <a href={item.unsubscribeUrl} target="_blank" rel="noopener noreferrer nofollow" title="Opens the sender's unsubscribe page" className="chip mr-1 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700">
      Unsubscribe
     </a>
    )}
    {item.externalUrl && (
     <a href={item.externalUrl} target="_blank" rel="noopener noreferrer" aria-label="Open in Gmail" title="Open in Gmail" className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-50">
      <ArrowSquareOutIcon className="h-4 w-4" aria-hidden="true" />
     </a>
    )}
    <SnoozeMenu iconOnly disabled={busy} onSnooze={onSnooze} align="right" />
    <button type="button" disabled={busy} onClick={onArchive} aria-label="Archive" title="Archive" className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-50">
     <ArchiveIcon className="h-4 w-4" aria-hidden="true" />
    </button>
   </div>
  </li>
 );
}
