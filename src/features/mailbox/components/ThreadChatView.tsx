import { useState, useRef, useEffect } from 'react';
import TagChip, { TagSkeleton } from '../../../components/tags/TagChip';
import TagPicker from '../../../components/tags/TagPicker';
import { useSetThreadTags, useTagColors } from '../../../lib/api/tags';
import {
  ArchiveIcon,
  ArrowClockwiseIcon,
  ArrowSquareOutIcon,
  CaretDownIcon,
  ChatCircleDotsIcon,
  EnvelopeSimpleIcon,
  LockKeyIcon,
  StarIcon,
  TrashIcon,
  TextAlignLeftIcon,
  XIcon,
} from '@phosphor-icons/react';
import { streamThreadSummary, useThread, useMarkThreadRead, useClassifyThread } from '../../../lib/api/threads';
import { accountTheme } from '../../../lib/accountTheme';
import ReplyComposer from './ReplyComposer';
import type { ReplyComposerHandle } from './ReplyComposer';
import MessageBody from './MessageBody';
import AttachmentList from './AttachmentList';
import SnoozeMenu from './SnoozeMenu';
import useThreadActions from '../hooks/useThreadActions';
import { useQueryClient } from '@tanstack/react-query';

interface ThreadChatViewProps {
  threadId: number;
  // Optional: AI-mailbox opens threads unscoped (no account filter).
  accountId?: number;
  onClose?: () => void;
}

export default function ThreadChatView({ threadId, accountId, onClose }: ThreadChatViewProps) {
  const { data: thread, isLoading, isError, error, refetch } = useThread(threadId, accountId);
  const { mutate: markReadInMail, isPending: isMarkingRead } = useMarkThreadRead();
  const { mutate: classify, isPending: isClassifying } = useClassifyThread();
  const { mutate: setThreadTags } = useSetThreadTags();
  const tagColors = useTagColors();
  const queryClient = useQueryClient();
  const { run: runAction, isPending: actionPending } = useThreadActions(accountId);
  // Archive / trash / snooze / mark unread all end with the panel closing,
  // like a mail client returning to the list. Star stays put.
  const act = async (action: Parameters<typeof runAction>[1], until?: Date, closeAfter = true) => {
    if (!thread) return;
    const ok = await runAction([thread.id], action, { until });
    if (ok && closeAfter) onClose?.();
  };

 // Opening marks the thread read in our system (backend zeroes it on the
 // detail fetch) — refresh the list so the row dims immediately.
 const loadedThreadId = thread?.id;
 useEffect(() => {
  if (loadedThreadId) {
   queryClient.invalidateQueries({ queryKey: ['threads'] });
  }
 }, [loadedThreadId, queryClient]);

 // True while the original mail is still unread at the provider.
 const providerUnread = thread?.messages.some((m) => m.labels.includes('UNREAD')) ?? false;

  // Ask the AI for tags once per thread, only if it was never tagged (by the AI or by hand).
  // Skipped for restricted threads: their mail never reaches a provider.
  const classifiedFor = useRef<number | null>(null);
 useEffect(() => {
  if (thread && !thread.hasRestricted && !thread.tagsAt && thread.aiLabels.length === 0 && classifiedFor.current !== thread.id) {
   classifiedFor.current = thread.id;
   classify(thread.id);
  }
 }, [thread, classify]);

 const handleChip = (chip: { id: string; url?: string }) => {
  if (chip.id === 'reply') {
   replyRef.current?.open('reply');
  } else if (chip.id === 'mark-read' && thread) {
   markReadInMail({ threadId: thread.id, accountId });
  } else if (chip.id === 'view-gmail' && chip.url) {
   window.open(chip.url, '_blank', 'noopener');
  }
 };

  const replyRef = useRef<ReplyComposerHandle>(null);
  // Click a message header to fold it away; all start open.
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const toggleCollapsed = (id: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  // True while the user sits near the bottom — only then do new messages
  // pull the scroll down. Reading history never jumps under you.
  const stickToBottomRef = useRef(true);

 // AI summary (cached on the thread, else streamed live).
 const [summary, setSummary] = useState<string | null>(null);
 const [summaryStreaming, setSummaryStreaming] = useState(false);
 const [summaryCollapsed, setSummaryCollapsed] = useState(false);
 const [summaryError, setSummaryError] = useState<string | null>(null);
  const summaryFor = useRef<number | null>(null);
 useEffect(() => {
  if (thread && summaryFor.current !== thread.id) {
   summaryFor.current = thread.id;
   setSummary(thread.summary ?? null);
   setSummaryCollapsed(false);
   setSummaryError(null);
  }
 }, [thread]);

 const startSummary = (force = false) => {
  if (!thread || summaryStreaming) return;
  setSummaryStreaming(true);
  setSummaryError(null);
  if (force) setSummary('');
  let acc = '';
  void streamThreadSummary(
   thread.id,
   (e) => {
    if (e.type === 'text') {
     acc += e.text;
     setSummary(acc);
    } else if (e.type === 'reset') {
     acc = '';
     setSummary('');
    } else if (e.type === 'cached') {
     setSummary(e.summary);
    } else {
     setSummaryError(e.message);
    }
   },
   force,
  ).finally(() => setSummaryStreaming(false));
 };

  const scrollToBottom = (smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  };

  const onMessagesScroll = () => {
    const el = messagesScrollRef.current;
    if (!el) return;
    stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  // New thread opened → jump straight to the latest. New message while
  // reading → only follow if the user was already at the bottom.
  const seenThreadId = thread?.id;
  const prevThreadId = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!thread?.messages) return;
    if (prevThreadId.current !== seenThreadId) {
      prevThreadId.current = seenThreadId;
      stickToBottomRef.current = true;
      scrollToBottom(false);
    } else if (stickToBottomRef.current) {
      scrollToBottom();
    }
  }, [thread?.messages, seenThreadId]);

 const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat(undefined, {
   month: 'short',
   day: 'numeric',
   year: 'numeric',
   hour: 'numeric',
   minute: '2-digit',
  }).format(date);
 };

  if (isLoading) {
    return (
      <div className="flex h-full flex-col gap-4 px-5 py-4" aria-busy="true" aria-label="Loading thread…">
        <div className="animate-skeleton h-6 w-2/3 rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
        <div className="animate-skeleton h-4 w-1/3 rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-start gap-3" aria-hidden="true">
            <div className="h-9 w-9 flex-shrink-0 rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="min-w-0 flex-1 space-y-2 rounded-2xl rounded-tl-sm bg-slate-50 p-4 dark:bg-slate-800/60">
              <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-5/6 rounded-full bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-2/3 rounded-full bg-slate-200 dark:bg-slate-700" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError || !thread) {
    return (
      <div className="flex flex-1 items-center justify-center py-12">
        <div className="text-center" role="alert">
          <ChatCircleDotsIcon weight="regular" className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600 " aria-hidden="true" />
          <h3 className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100 ">Couldn’t open this thread</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 ">
            {error instanceof Error ? error.message : 'The selected thread could not be found.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => void refetch()}
              className="btn-primary !w-auto !py-2 !text-sm"
            >
              <ArrowClockwiseIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                Back to inbox
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

 const inTrash = thread.messages.length > 0 && thread.messages.every((m) => m.labels.includes('TRASH'));
 const inboxless = inTrash || !thread.messages.some((m) => m.labels.includes('INBOX'));

 return (
  <div className="flex h-full flex-col bg-slate-50 dark:bg-slate-950 ">
   {/* Thread header */}
   <div className="border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 ">
    <div className="flex items-start justify-between gap-3">
     <div className="min-w-0">
      <h2 className="truncate text-base font-medium text-slate-900 dark:text-slate-100 ">
       {thread.subject}
      </h2>
      <p className="truncate text-sm text-slate-500 dark:text-slate-400 ">
       {thread.participants.map(p => p.name || p.address).join(', ')}
      </p>
      {/* The Tags button comes first so it stays put (and its menu with it) as chips come and go. */}
      <div className="mt-2 flex min-h-6 flex-wrap items-center gap-1.5">
        <TagPicker
          selected={thread.aiLabels}
          disabled={isClassifying}
          onChange={(tags) => setThreadTags({ threadId: thread.id, tags })}
        />
        {thread.aiLabels.length === 0 && isClassifying && !thread.hasRestricted ? (
          <TagSkeleton count={3} size="md" />
        ) : (
          thread.aiLabels.map((label) => (
            <span key={label} className="animate-msg-in">
              <TagChip name={label} color={tagColors.get(label)} size="md" />
            </span>
          ))
        )}
      </div>
     </div>
     {onClose && (
      <div className="flex flex-shrink-0 items-center gap-1">
       <button
        onClick={() => startSummary(false)}
        disabled={summaryStreaming || thread.hasRestricted}
        title={thread.hasRestricted ? 'Unavailable for threads with restricted contacts' : 'Summarize this thread with AI'}
        className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
       >
        <TextAlignLeftIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
        {summaryStreaming ? 'Summarizing…' : 'Summarize'}
       </button>
       {providerUnread && (
        <button
         onClick={() => markReadInMail({ threadId: thread.id, accountId })}
         disabled={isMarkingRead}
         title="Also mark as read in the original Gmail message"
         className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
        >
         {isMarkingRead ? 'Marking…' : 'Mark read in mail'}
        </button>
       )}
       <button
        onClick={onClose}
        aria-label="Close thread panel"
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
       >
        <XIcon weight="regular" className="h-[18px] w-[18px]" aria-hidden="true" />
       </button>
      </div>
     )}
    </div>
   </div>

   {/* Mail actions */}
   <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 bg-white px-4 py-1.5 dark:border-slate-800 dark:bg-slate-900" role="toolbar" aria-label="Thread actions">
    {inboxless ? (
     <button type="button" disabled={actionPending} onClick={() => void act(inTrash ? 'restore' : 'unarchive')} className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50">
      <ArchiveIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
      {inTrash ? 'Restore' : 'Move to inbox'}
     </button>
    ) : (
     <button type="button" disabled={actionPending} onClick={() => void act('archive')} className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50">
      <ArchiveIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
      Archive
     </button>
    )}
    {!inTrash && (
     <button type="button" disabled={actionPending} onClick={() => void act('trash')} className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50">
      <TrashIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
      Delete
     </button>
    )}
    <button
     type="button"
     disabled={actionPending}
     onClick={() => void act(thread.isStarred ? 'unstar' : 'star', undefined, false)}
     aria-pressed={thread.isStarred}
     className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
    >
     <StarIcon weight={thread.isStarred ? 'fill' : 'regular'} className={`h-4 w-4 ${thread.isStarred ? 'text-amber-500' : ''}`} aria-hidden="true" />
     {thread.isStarred ? 'Starred' : 'Star'}
    </button>
    <SnoozeMenu disabled={actionPending} onSnooze={(at) => void act('snooze', at)} align="left" />
    <button type="button" disabled={actionPending} onClick={() => void act('unread')} className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50">
     <EnvelopeSimpleIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
     Mark unread
    </button>
    {thread.externalUrl && (
     <a
      href={thread.externalUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
     >
      <ArrowSquareOutIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
      Open in Gmail
     </a>
    )}
    {thread.snoozedUntil && new Date(thread.snoozedUntil).getTime() > Date.now() && (
     <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
      Snoozed until {new Date(thread.snoozedUntil).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
     </span>
    )}
   </div>

   {/* Restricted notice — this thread's mail never reaches AI features */}
   {thread.hasRestricted && (
    <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-5 py-2.5">
     <LockKeyIcon weight="regular" className="h-4 w-4 flex-shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
     <p className="text-xs text-slate-500 dark:text-slate-400 ">
      Includes a restricted contact, excluded from AI labels, summaries, and brief.
     </p>
    </div>
   )}

   {/* AI summary card */}
   {(summary || summaryStreaming || summaryError) && (
    <div className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-5 py-3">
     <div className="flex items-center justify-between gap-2">
      <button
       type="button"
       onClick={() => setSummaryCollapsed((v) => !v)}
       aria-expanded={!summaryCollapsed}
       className="chip !ps-0 text-slate-700 dark:text-slate-200"
      >
       <TextAlignLeftIcon weight="regular" className="h-3.5 w-3.5" aria-hidden="true" />
       Summary
       <CaretDownIcon weight="regular" className={`h-3.5 w-3.5 transition-transform ${summaryCollapsed ? '-rotate-90' : ''}`} aria-hidden="true" />
      </button>
      <button
       type="button"
       onClick={() => startSummary(true)}
       disabled={summaryStreaming}
       title="Regenerate summary"
       aria-label="Regenerate summary"
       className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors duration-150 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
       <ArrowClockwiseIcon weight="regular" className={`h-3.5 w-3.5 ${summaryStreaming ? 'animate-spin' : ''}`} aria-hidden="true" />
      </button>
     </div>
     {!summaryCollapsed && (
      <div className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">
       {summary}
       {summaryStreaming && <span className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-brand-400" aria-hidden="true" />}
       {summaryError && <span className="text-red-600">Couldn’t generate a summary: {summaryError}</span>}
      </div>
     )}
    </div>
   )}

    {/* Messages: one straight column, each message its own block with a divider */}
    <div ref={messagesScrollRef} onScroll={onMessagesScroll} className="flex-1 overflow-y-auto overscroll-contain bg-white dark:bg-slate-900">
     <ol className="divide-y divide-slate-900/[0.08] dark:divide-white/10">
      {thread.messages.map((message) => {
       const sender = message.from[0];
       const isCollapsed = collapsed.has(message.id);
       const people = (list: { name: string; address: string }[] | undefined) =>
        (list ?? []).map((p) => p.name || p.address);
       const recipients = people(message.to);
       const ccs = people(message.cc);
       const short = (names: string[]) =>
        names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
       return (
        <li key={message.id} className="group/message px-5 py-4">
         <div className="flex items-start gap-3">
          <button
           type="button"
           onClick={() => toggleCollapsed(message.id)}
           aria-expanded={!isCollapsed}
           className="flex min-w-0 flex-1 items-start gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
           <span className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${accountTheme(message.accountId).avatar}`}>
            <span className={`text-sm font-medium ${accountTheme(message.accountId).avatarText}`}>
             {sender?.name?.charAt(0) || sender?.address?.charAt(0) || 'U'}
            </span>
           </span>
           <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline gap-x-2">
             <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{sender?.name || sender?.address}</span>
             {sender?.name && <span className="truncate text-xs text-slate-500 dark:text-slate-400">&lt;{sender.address}&gt;</span>}
            </span>
            <span
             className="block truncate text-xs text-slate-500 dark:text-slate-400"
             title={`To: ${recipients.join(', ')}${ccs.length ? `\nCc: ${ccs.join(', ')}` : ''}`}
            >
             {isCollapsed
              ? message.body.replace(/\s+/g, ' ').slice(0, 140)
              : `to ${short(recipients) || 'me'}${ccs.length ? ` · cc ${short(ccs)}` : ''}`}
            </span>
           </span>
          </button>
          <div className="flex flex-shrink-0 items-center gap-1">
           {message.externalUrl && (
            <a
             href={message.externalUrl}
             target="_blank"
             rel="noopener noreferrer"
             aria-label="Open this message in Gmail"
             title="Open in Gmail"
             className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 opacity-0 transition-opacity duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 group-hover/message:opacity-100 pointer-coarse:opacity-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
            >
             <ArrowSquareOutIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
            </a>
           )}
           <time dateTime={message.date} className="font-tabular text-xs text-slate-500 dark:text-slate-400">
            {formatDateTime(message.date)}
           </time>
          </div>
         </div>
         {!isCollapsed && (
          <div className="mt-3 pl-11">
           <MessageBody html={message.htmlBody} text={message.body} />
           <AttachmentList attachments={message.attachments} />
          </div>
         )}
        </li>
       );
      })}
     </ol>
     <div ref={messagesEndRef} />
    </div>

   {/* Action chips */}
   {thread.chips && thread.chips.length > 0 && (
    <div className="flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 pb-1 pt-3">
     {thread.chips.map((chip) => (
      <button
       key={chip.id}
       type="button"
       onClick={() => handleChip(chip)}
       className="chip bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
       {chip.label}
      </button>
     ))}
    </div>
   )}

   <ReplyComposer
    ref={replyRef}
    thread={thread}
    accountId={accountId}
    // Follow the new message down the thread.
    onSent={() => {
     stickToBottomRef.current = true;
    }}
   />
  </div>
 );
}
