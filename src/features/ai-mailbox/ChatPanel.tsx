import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRightIcon, PaperPlaneTiltIcon, SparkleIcon, TargetIcon } from '@phosphor-icons/react';
import { streamChatMessage, useConversationHistory } from '../../lib/api/conversations';
import type { CardFilter, ChatCards, ChatMessage } from '../../lib/api/conversations';
import { mailboxLink } from '../../lib/api/trackers';
import type { Tracker } from '../../lib/api/trackers';
import { timeAgo } from '../../lib/accountHealth';
import TrackDialog from '../trackers/TrackDialog';
import ChatText from './ChatText';

// Filters of answers seen in this visit, by conversation + card threads. History carries no filter,
// so this keeps Track/Show all on those answers while switching between chats (lost on reload).
const seenFilters = new Map<string, CardFilter>();
const SEEN_FILTERS_MAX = 200;
const cardKey = (id: number | null, c: ChatCards) => `${id}:${c.threads.map((t) => t.threadId).join(',')}`;

const EXAMPLES = ['Show my Canara Bank mails from this month', 'Latest 5 mails from Sam', 'Mails tagged Finance'];

interface ChatPanelProps {
  /** null = a new chat; it is created when the first message is sent. */
  conversationId: number | null;
  ensureConversation: () => Promise<number>;
  onOpenThread: (id: number) => void;
  onTracked: (t: Tracker) => void;
}

interface Pending {
  question: string;
  text: string;
  cards: ChatCards[];
  error: string | null;
}

/**
 * One chat session. Messages are a straight column; an answer that found mail
 * shows it as rows, with "Show all in Mailbox" and "Track" when the search can be reused.
 */
export default function ChatPanel({ conversationId, ensureConversation, onOpenThread, onTracked }: ChatPanelProps) {
  const qc = useQueryClient();
  const { data: history = [], isLoading } = useConversationHistory(conversationId);
  const [pending, setPending] = useState<Pending | null>(null);
  const [input, setInput] = useState('');
  const [tracking, setTracking] = useState<CardFilter | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Leaving the chat (the panel unmounts on a switch) cancels an answer still streaming.
  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [history.length, pending?.text, pending?.cards.length]);

  const busy = pending !== null && pending.error === null;

  const send = async (e?: FormEvent, preset?: string) => {
    e?.preventDefault();
    const question = (preset ?? input).trim();
    if (!question || busy) return;
    setInput('');
    setPending({ question, text: '', cards: [], error: null });
    const abort = new AbortController();
    abortRef.current = abort;
    let id: number;
    try {
      id = conversationId ?? (await ensureConversation());
    } catch {
      setPending((p) => p && { ...p, error: 'Couldn’t start a chat. Try again.' });
      return;
    }
    let failed: string | null = null;
    // Collected here, not read back from state: the last cards and "done" can arrive in one chunk,
    // before React has re-rendered, and the Track filter must not be lost.
    const live: ChatCards[] = [];
    let ended = false; // a "done" or "error" arrived; a stream that just stops is a lost connection
    try {
      await streamChatMessage(
        id,
        question,
        (ev) => {
          if (ev.type === 'text') setPending((p) => p && { ...p, text: p.text + ev.text });
          else if (ev.type === 'reset') setPending((p) => p && { ...p, text: '' });
          else if (ev.type === 'cards') {
            const card: ChatCards = { kind: ev.kind, threads: ev.threads, filter: ev.filter };
            live.push(card);
            setPending((p) => p && { ...p, cards: [...p.cards, card] });
          }
          else if (ev.type === 'done') {
            ended = true;
            if (!ev.ok) failed = ev.text || 'I couldn’t answer that. Try again in a moment.';
          } else if (ev.type === 'error') {
            ended = true;
            failed = ev.code === 'BUSY' ? 'Still answering your last message. Wait a moment.' : 'The assistant is unavailable right now. Try again in a moment.';
          }
        },
        abort.signal,
      );
    } catch {
      if (abort.signal.aborted) return;
      failed = 'Lost the connection. Try again.';
    }
    if (!ended && !failed) failed = 'Lost the connection. Try again.';
    if (failed) {
      // The first message still named the chat, so refresh the tab titles.
      void qc.invalidateQueries({ queryKey: ['conversations'] });
      setPending((p) => p && { ...p, error: failed });
      return;
    }
    // The finished turn now lives in the history; keep the live cards (they carry the Track filter).
    rememberFilters(id, live);
    await qc.invalidateQueries({ queryKey: ['conversation', id] });
    await qc.invalidateQueries({ queryKey: ['conversations'] });
    setPending(null);
  };

  // Live answers carry the search filter; history doesn't, so keep it per session in memory.
  const rememberFilters = (id: number, cards: ChatCards[]) => {
    for (const c of cards) if (c.filter) seenFilters.set(cardKey(id, c), c.filter);
    // Oldest first in a Map: drop from the front past the cap.
    for (const k of seenFilters.keys()) {
      if (seenFilters.size <= SEEN_FILTERS_MAX) break;
      seenFilters.delete(k);
    }
  };
  const filterFor = (c: ChatCards): CardFilter | undefined => c.filter ?? seenFilters.get(cardKey(conversationId, c));

  const empty = history.length === 0 && !pending;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto" aria-live="polite">
        {isLoading && conversationId !== null ? (
          <p className="px-6 py-5 text-sm text-slate-500 dark:text-slate-400">Loading the chat…</p>
        ) : empty ? (
          <div className="mx-auto max-w-xl px-6 py-10">
            <h2 className="text-lg font-medium text-slate-900 dark:text-slate-50">Ask about your mail</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Find mail by sender, topic, date or unread, get a thread summarised, or a reply drafted. When an answer lists mail, press <span className="font-medium">Track</span> to keep that list up to date.
            </p>
            <div className="mt-4 flex flex-col items-start gap-1.5">
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" onClick={() => void send(undefined, ex)} className="chip border border-slate-900/[0.1] text-left text-slate-700 transition-[background-color,transform] duration-150 hover:bg-slate-50 active:scale-[0.97] dark:border-white/15 dark:text-slate-200 dark:hover:bg-slate-800">
                  {ex}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-6">
            {history.map((m) => (
              <MessageRow key={`${m.turn}-${m.role}`} m={m} filterFor={filterFor} onOpenThread={onOpenThread} onTrack={setTracking} />
            ))}
            {pending && (
              <>
                <MessageRow m={{ turn: -1, role: 'user', content: pending.question, at: '' }} filterFor={filterFor} onOpenThread={onOpenThread} onTrack={setTracking} />
                <AssistantRow>
                  {pending.error ? (
                    <p className="text-sm text-red-700 dark:text-red-400" role="alert">{pending.error}</p>
                  ) : pending.text ? (
                    <ChatText text={pending.text} />
                  ) : (
                    <AnswerSkeleton />
                  )}
                  {pending.cards.map((c, i) => (
                    <CardList key={i} cards={c} filter={c.filter} onOpenThread={onOpenThread} onTrack={setTracking} />
                  ))}
                </AssistantRow>
              </>
            )}
          </ol>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={(e) => void send(e)} className="border-t border-slate-900/[0.08] p-3 dark:border-white/10">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about a sender, topic, date or unread mail" aria-label="Message the assistant" autoComplete="off" maxLength={2000} className="field !h-10 !px-3 !text-sm" />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send"
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white transition-[background-color,transform,opacity] duration-150 active:scale-[0.95] hover:bg-brand-700 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:bg-brand-400 dark:text-slate-950 dark:hover:bg-brand-300 dark:focus-visible:ring-offset-slate-900"
          >
            <PaperPlaneTiltIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>

      {tracking && (
        <TrackDialog
          filter={tracking}
          onClose={() => setTracking(null)}
          onCreated={(t) => {
            setTracking(null);
            onTracked(t);
          }}
        />
      )}
    </div>
  );
}

function MessageRow({ m, filterFor, onOpenThread, onTrack }: { m: ChatMessage; filterFor: (c: ChatCards) => CardFilter | undefined; onOpenThread: (id: number) => void; onTrack: (f: CardFilter) => void }) {
  // Your messages sit on the right as a bubble; answers run full width from the left, no box.
  if (m.role === 'user') {
    return (
      <li className="animate-msg-in flex justify-end">
        <p className="max-w-[80%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-slate-100 px-4 py-2.5 text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-50">
          {m.content}
        </p>
      </li>
    );
  }
  return (
    <AssistantRow>
      {m.failed ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No answer for this message.</p>
      ) : (
        <ChatText text={m.content ?? ''} />
      )}
      {m.cards?.map((c, i) => <CardList key={i} cards={c} filter={filterFor(c)} onOpenThread={onOpenThread} onTrack={onTrack} />)}
    </AssistantRow>
  );
}

function AssistantRow({ children }: { children: ReactNode }) {
  return (
    <li className="animate-msg-in flex gap-3">
      <SparkleIcon weight="fill" className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

/** While the answer is on its way: a status line and text-shaped shimmer bars. */
function AnswerSkeleton() {
  return (
    <div role="status" aria-label="Looking through your mail">
      <p className="flex items-center gap-2 text-sm font-medium text-brand-700 dark:text-brand-300">
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-600/25 border-t-brand-600 dark:border-brand-400/25 dark:border-t-brand-400" aria-hidden="true" />
        Looking through your mail…
      </p>
      <div className="mt-4 space-y-2.5" aria-hidden="true">
        <div className="skeleton-shimmer h-3 w-[92%] rounded-md" />
        <div className="skeleton-shimmer h-3 w-[78%] rounded-md" />
        <div className="skeleton-shimmer h-3 w-[56%] rounded-md" />
      </div>
    </div>
  );
}

function CardList({ cards, filter, onOpenThread, onTrack }: { cards: ChatCards; filter?: CardFilter; onOpenThread: (id: number) => void; onTrack: (f: CardFilter) => void }) {
  if (cards.threads.length === 0) return null;
  return (
    <div className="animate-msg-in mt-3">
      <ul className="divide-y divide-slate-900/[0.06] overflow-hidden rounded-xl border border-slate-900/[0.08] dark:divide-white/10 dark:border-white/10">
        {cards.threads.map((t) => (
          <li key={t.threadId}>
            <button type="button" onClick={() => onOpenThread(t.threadId)} className="block w-full px-4 py-2.5 text-left transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 dark:hover:bg-white/[0.03]">
              <span className="flex items-baseline gap-2">
                <span className={`truncate text-sm ${t.unread ? 'font-semibold' : 'font-medium'} text-slate-900 dark:text-slate-50`}>{t.from}</span>
                <span className="font-tabular flex-shrink-0 text-xs text-slate-500 dark:text-slate-400">{timeAgo(t.lastActivityAt)}</span>
              </span>
              <span className="block truncate text-sm text-slate-800 dark:text-slate-100">{t.subject}</span>
              <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{t.snippet}</span>
            </button>
          </li>
        ))}
      </ul>
      {filter && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Link to={mailboxLink(filter)} className="chip flex items-center gap-1.5 text-slate-600 transition-[background-color,transform] duration-150 hover:bg-slate-100 active:scale-[0.97] dark:text-slate-300 dark:hover:bg-slate-800">
            Show all in Mailbox <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button type="button" onClick={() => onTrack(filter)} className="chip flex items-center gap-1.5 border border-brand-600/40 text-brand-700 transition-[background-color,transform] duration-150 hover:bg-brand-50 active:scale-[0.97] dark:border-brand-400/40 dark:text-brand-300 dark:hover:bg-brand-400/10">
            <TargetIcon className="h-3.5 w-3.5" aria-hidden="true" /> Track
          </button>
        </div>
      )}
    </div>
  );
}
