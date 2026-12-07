import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, PaperPlaneTiltIcon, TargetIcon } from '@phosphor-icons/react';
import { useAsk } from '../../lib/api/aiMailbox';
import type { AskResponse } from '../../lib/api/aiMailbox';
import { mailboxLink } from '../../lib/api/trackers';
import type { Tracker } from '../../lib/api/trackers';
import { timeAgo } from '../../lib/accountHealth';
import TrackDialog from '../trackers/TrackDialog';

interface Turn {
  role: 'user' | 'assistant';
  content: string;
  ask?: AskResponse;
}

const EXAMPLES = ['How much did I pay Canara Bank this month?', 'Mail from Sam last week', 'Invoices due soon'];

interface AskChatProps {
  onOpenThread: (id: number) => void;
  /** A tracker was just created: the page switches to its tab. */
  onTracked: (t: Tracker) => void;
}

/**
 * Ask your mail. An answer shows the first few matching mails; "Show more"
 * opens the Mailbox with the same filter, and "Track" saves it so the list
 * keeps itself up to date. Track only appears when there is a reusable filter.
 */
export default function AskChat({ onOpenThread, onTracked }: AskChatProps) {
  const { mutate: ask, isPending } = useAsk();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [tracking, setTracking] = useState<AskResponse['filter']>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, isPending]);

  const send = (e?: FormEvent, preset?: string) => {
    e?.preventDefault();
    const question = (preset ?? input).trim();
    if (!question || isPending) return;
    setTurns((t) => [...t, { role: 'user', content: question }]);
    setInput('');
    ask(question, {
      onSuccess: (res) => setTurns((t) => [...t, { role: 'assistant', content: res.answer, ask: res }]),
      onError: () => setTurns((t) => [...t, { role: 'assistant', content: 'Something went wrong. Try again.' }]),
    });
  };

  return (
    <div className="flex h-[42%] flex-col border-b border-slate-900/[0.08] bg-white dark:border-white/10 dark:bg-slate-900 md:h-auto md:w-96 md:flex-shrink-0 md:border-b-0 md:border-r">
      <div className="border-b border-slate-900/[0.08] px-5 py-3 dark:border-white/10">
        <h2 className="text-base font-medium text-slate-900 dark:text-slate-50">Ask your mail</h2>
      </div>

      <div className="flex-1 overflow-y-auto" aria-live="polite">
        {turns.length === 0 ? (
          <div className="px-5 py-5">
            <p className="text-sm text-slate-600 dark:text-slate-300">Ask about a sender, a topic or money. Then press <span className="font-medium">Track</span> to keep that list up to date.</p>
            <div className="mt-3 flex flex-col items-start gap-1.5">
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" onClick={() => send(undefined, ex)} className="chip border border-slate-900/[0.1] text-left text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-slate-800">
                  {ex}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol className="divide-y divide-slate-900/[0.06] dark:divide-white/10">
            {turns.map((t, i) => (
              <li key={i} className="px-5 py-4">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.role === 'user' ? 'You' : 'Answer'}</p>
                <p className={`mt-1 text-sm ${t.role === 'user' ? 'font-medium text-slate-900 dark:text-slate-50' : 'text-slate-800 dark:text-slate-100'}`}>{t.content}</p>
                {t.ask && (
                  <>
                    {t.ask.mode === 'search' && t.ask.sources.length > 0 && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">The AI answer isn’t available right now. These are the best matches.</p>
                    )}
                    {t.ask.sources.length > 0 && (
                      <ul className="mt-2.5 divide-y divide-slate-900/[0.06] overflow-hidden rounded-xl border border-slate-900/[0.08] dark:divide-white/10 dark:border-white/10">
                        {t.ask.sources.slice(0, 5).map((s) => (
                          <li key={s.threadId}>
                            <button type="button" onClick={() => onOpenThread(s.threadId)} className="block w-full px-3 py-2 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 dark:hover:bg-white/[0.03]">
                              <span className="flex items-baseline gap-2">
                                <span className="truncate text-xs font-medium text-slate-900 dark:text-slate-50">{s.from}</span>
                                {s.date && <span className="font-tabular flex-shrink-0 text-[11px] text-slate-500 dark:text-slate-400">{timeAgo(s.date)}</span>}
                              </span>
                              <span className="block truncate text-sm text-slate-700 dark:text-slate-200">{s.subject}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {t.ask.filter && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <Link to={mailboxLink(t.ask.filter)} className="chip flex items-center gap-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                          {t.ask.total > Math.min(5, t.ask.sources.length) ? `Show all ${t.ask.total} in Mailbox` : 'Open in Mailbox'}
                          <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <button type="button" onClick={() => setTracking(t.ask!.filter)} className="chip flex items-center gap-1.5 border border-brand-600/40 text-brand-700 hover:bg-brand-50 dark:border-brand-400/40 dark:text-brand-300 dark:hover:bg-brand-400/10">
                          <TargetIcon className="h-3.5 w-3.5" aria-hidden="true" /> Track
                        </button>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
            {isPending && (
              <li className="px-5 py-4">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Answer</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Looking through your mail…</p>
              </li>
            )}
          </ol>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="flex items-center gap-2 border-t border-slate-900/[0.08] p-3 dark:border-white/10">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about a sender, topic or spending" aria-label="Ask your mail" autoComplete="off" maxLength={300} className="field !h-9 !px-3 !text-sm" />
        <button
          type="submit"
          disabled={isPending || !input.trim()}
          aria-label="Send question"
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white transition-colors duration-150 hover:bg-brand-700 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:bg-brand-400 dark:text-slate-950 dark:hover:bg-brand-300 dark:focus-visible:ring-offset-slate-900"
        >
          <PaperPlaneTiltIcon className="h-4 w-4" aria-hidden="true" />
        </button>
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
