import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { XIcon } from '@phosphor-icons/react';
import { useCreateTracker } from '../../lib/api/trackers';
import type { Tracker, TrackerFilter, TrackerKind } from '../../lib/api/trackers';
import { useToastStore } from '../../store/useToastStore';
import { tagStyle, useTags } from '../../lib/api/tags';

const WANTS: { kind: TrackerKind; label: string; hint: string }[] = [
  { kind: 'NONE', label: 'Just list them', hint: 'Keep every matching mail in one place.' },
  { kind: 'EXPENSE', label: 'Expenses', hint: 'Pull out amount, who and date, and total them.' },
  { kind: 'DEADLINE', label: 'Deadlines', hint: 'Pull out due dates and show what is next.' },
  { kind: 'CUSTOM', label: 'Something else', hint: 'Describe what to pull out of each mail.' },
];
const UNTIL: { id: string; label: string }[] = [
  { id: 'forever', label: 'Forever' },
  { id: '1m', label: '1 month' },
  { id: '3m', label: '3 months' },
  { id: 'date', label: 'Pick a date' },
];

const list = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean);

const inDays = (d: number) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  t.setHours(23, 59, 59, 0);
  return t.toISOString();
};

const guessName = (f: TrackerFilter): string => {
  const base = f.q || f.from || [...(f.senders ?? []), ...(f.keywords ?? []), ...(f.topics ?? [])].slice(0, 3).join(' ') || (f.tag ? `${f.tag} mail` : '') || 'Tracker';
  return base.length > 60 ? `${base.slice(0, 57)}…` : base.replace(/^\w/, (c) => c.toUpperCase());
};

interface TrackDialogProps {
  filter: TrackerFilter;
  onClose: () => void;
  onCreated: (t: Tracker) => void;
}

/**
 * "What do you want to track?": the filter (editable), how long, and what to
 * pull out of the mails. Nothing is tracked until this is submitted.
 */
export default function TrackDialog({ filter, onClose, onCreated }: TrackDialogProps) {
  const create = useCreateTracker();
  const show = useToastStore((s) => s.show);
  const [name, setName] = useState(() => guessName(filter));
  const [q, setQ] = useState(filter.q ?? '');
  const [from, setFrom] = useState(filter.from ?? '');
  // The assistant's searches match by keywords/senders/topics (scored like a category), so edit those as lists.
  const ruleMode = Boolean(filter.keywords?.length || filter.senders?.length || filter.topics?.length);
  const [keywords, setKeywords] = useState((filter.keywords ?? []).join(', '));
  const [senders, setSenders] = useState((filter.senders ?? []).join(', '));
  // Tags: several, ranked with the words (assistant search), or one exact tag (Mailbox filter).
  const [topics, setTopics] = useState<string[]>(filter.topics ?? []);
  const [tag, setTag] = useState<string | null>(filter.tag ?? null);
  const [after, setAfter] = useState(filter.after ?? '');
  // A window that reaches today ("this month") would stop the tracker catching new mail, so leave the end open.
  const [before, setBefore] = useState(() => (filter.before && filter.before < new Date().toISOString().slice(0, 10) ? filter.before : ''));
  const [until, setUntil] = useState('forever');
  const [untilDate, setUntilDate] = useState('');
  const [kind, setKind] = useState<TrackerKind>('NONE');
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const endsAt = useMemo(() => {
    if (until === '1m') return inDays(30);
    if (until === '3m') return inDays(90);
    if (until === 'date' && untilDate) return new Date(`${untilDate}T23:59:59`).toISOString();
    return undefined;
  }, [until, untilDate]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const rule = { keywords: list(keywords), senders: list(senders), topics };
    if (ruleMode ? !rule.keywords.length && !rule.senders.length && !rule.topics.length : !q.trim() && !from.trim() && !tag) return setError('Add some words, a sender or a tag to match.');
    if (until === 'date' && !untilDate) return setError('Pick the end date.');
    if (kind === 'CUSTOM' && !prompt.trim()) return setError('Say what to pull out of each mail.');
    create.mutate(
      {
        name: name.trim() || guessName(ruleMode ? rule : { q, from, tag: tag ?? undefined }),
        filter: {
          ...(ruleMode
            ? { keywords: rule.keywords.length ? rule.keywords : undefined, senders: rule.senders.length ? rule.senders : undefined, topics: rule.topics.length ? rule.topics : undefined }
            : { q: q.trim() || undefined, from: from.trim() || undefined, tag: tag ?? undefined }),
          after: after || undefined,
          before: before || undefined,
        },
        extractKind: kind,
        extractPrompt: kind === 'CUSTOM' ? prompt.trim() : undefined,
        endsAt,
      },
      {
        onSuccess: (t) => {
          show({ message: `Tracking “${t.name}”. New matching mail will show up there.` });
          onCreated(t);
        },
        onError: (err) => setError(err.message || 'Couldn’t start tracking. Try again.'),
      },
    );
  };

  return createPortal(
    <div className="animate-backdrop-in fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="track-title"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="animate-dialog-in max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-900/[0.08] bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="track-title" className="text-base font-medium text-slate-900 dark:text-slate-50">Track this</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Today’s mail and everything that arrives later, kept in your tracker list.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800">
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="trk-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300">Name</label>
            <input id="trk-name" ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="off" className="field mt-1 !h-9 !text-sm" />
          </div>

          <fieldset>
            <legend className="text-xs font-medium text-slate-600 dark:text-slate-300">What to watch</legend>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              {ruleMode ? (
                <>
                  <div>
                    <label htmlFor="trk-kw" className="block text-xs text-slate-500 dark:text-slate-400">Keywords (comma separated)</label>
                    <input id="trk-kw" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="invoice, receipt" autoComplete="off" className="field mt-1 !h-9 !text-sm" />
                  </div>
                  <div>
                    <label htmlFor="trk-snd" className="block text-xs text-slate-500 dark:text-slate-400">Senders (comma separated)</label>
                    <input id="trk-snd" value={senders} onChange={(e) => setSenders(e.target.value)} placeholder="optional" autoComplete="off" className="field mt-1 !h-9 !text-sm" />
                  </div>
                  <TagToggles label="Tags (any of them)" selected={topics} onToggle={(n) => setTopics((t) => (t.includes(n) ? t.filter((x) => x !== n) : [...t, n].slice(0, 8)))} />
                </>
              ) : (
                <>
              <div>
                <label htmlFor="trk-q" className="block text-xs text-slate-500 dark:text-slate-400">Words in the mail</label>
                <input id="trk-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="canara bank" autoComplete="off" className="field mt-1 !h-9 !text-sm" />
              </div>
              <div>
                <label htmlFor="trk-from" className="block text-xs text-slate-500 dark:text-slate-400">From (name or address)</label>
                <input id="trk-from" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="optional" autoComplete="off" className="field mt-1 !h-9 !text-sm" />
              </div>
              <TagToggles label="Tag (optional)" selected={tag ? [tag] : []} onToggle={(n) => setTag((t) => (t === n ? null : n))} />
                </>
              )}
              <div>
                <label htmlFor="trk-after" className="block text-xs text-slate-500 dark:text-slate-400">Only after</label>
                <input id="trk-after" type="date" value={after} onChange={(e) => setAfter(e.target.value)} className="field mt-1 !h-9 !px-2 !text-sm" />
              </div>
              <div>
                <label htmlFor="trk-before" className="block text-xs text-slate-500 dark:text-slate-400">Only before</label>
                <input id="trk-before" type="date" value={before} onChange={(e) => setBefore(e.target.value)} className="field mt-1 !h-9 !px-2 !text-sm" />
              </div>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{ruleMode ? 'Matches like the assistant’s search: mail with any of these words, senders or tags, best matches first.' : 'Matching uses these exact words and tag, so you can always see why a mail is in the tracker.'} Leave “Only before” empty to keep catching new mail.</p>
          </fieldset>

          <fieldset>
            <legend className="text-xs font-medium text-slate-600 dark:text-slate-300">Keep tracking until</legend>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {UNTIL.map((u) => (
                <label key={u.id} className={`chip cursor-pointer border transition-colors duration-150 ${until === u.id ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-400/15 dark:text-brand-300' : 'border-slate-900/[0.1] text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                  <input type="radio" name="until" value={u.id} checked={until === u.id} onChange={() => setUntil(u.id)} className="sr-only" />
                  {u.label}
                </label>
              ))}
              {until === 'date' && (
                <input type="date" aria-label="End date" value={untilDate} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setUntilDate(e.target.value)} className="field !h-8 !w-auto !px-2 !text-sm" />
              )}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-xs font-medium text-slate-600 dark:text-slate-300">What do you want from these mails?</legend>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              {WANTS.map((w) => (
                <label key={w.kind} className={`cursor-pointer rounded-xl border px-3 py-2 transition-colors duration-150 ${kind === w.kind ? 'border-brand-600 bg-brand-50 dark:border-brand-400 dark:bg-brand-400/15' : 'border-slate-900/[0.1] hover:bg-slate-50 dark:border-white/15 dark:hover:bg-slate-800'}`}>
                  <input type="radio" name="kind" value={w.kind} checked={kind === w.kind} onChange={() => setKind(w.kind)} className="sr-only" />
                  <span className="block text-sm font-medium text-slate-900 dark:text-slate-50">{w.label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{w.hint}</span>
                </label>
              ))}
            </div>
            {kind === 'CUSTOM' && (
              <div className="mt-2">
                <label htmlFor="trk-prompt" className="block text-xs text-slate-500 dark:text-slate-400">Pull out of each mail</label>
                <input id="trk-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={300} placeholder="Which are refunds, and for how much?" autoComplete="off" className="field mt-1 !h-9 !text-sm" />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">An AI model reads each matching mail once for this. Restricted contacts are skipped.</p>
              </div>
            )}
          </fieldset>
        </div>

        {error && <p className="mt-3 text-sm text-red-700 dark:text-red-400" role="alert">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary !w-auto !px-4 !py-2 !text-sm">Cancel</button>
          <button type="submit" disabled={create.isPending} className="btn-primary !w-auto !px-4 !py-2 !text-sm disabled:opacity-50">
            {create.isPending ? 'Starting…' : 'Start tracking'}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

/** The user's tags as toggle pills (colored dot + name). */
function TagToggles({ label, selected, onToggle }: { label: string; selected: string[]; onToggle: (name: string) => void }) {
  const { data: tags = [], isLoading } = useTags();
  // A tag in the filter the user no longer has still shows, so it can be removed.
  const names = [...tags.map((t) => t.name), ...selected.filter((s) => !tags.some((t) => t.name === s))];
  return (
    <div className="sm:col-span-2" role="group" aria-label={label}>
      <span className="block text-xs text-slate-500 dark:text-slate-400">{label}</span>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {isLoading
          ? ['w-14', 'w-16', 'w-12', 'w-20'].map((w, i) => <span key={i} className={`skeleton-shimmer h-7 rounded-full ${w}`} aria-hidden="true" />)
          : names.map((n) => {
              const on = selected.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggle(n)}
                  className={`flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium ring-1 ring-inset transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                    on ? 'bg-slate-900 text-white ring-slate-900 dark:bg-slate-50 dark:text-slate-900 dark:ring-slate-50' : 'text-slate-700 ring-slate-900/[0.1] hover:bg-slate-50 dark:text-slate-200 dark:ring-white/15 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${tagStyle(tags.find((t) => t.name === n)?.color).dot}`} aria-hidden="true" />
                  {n}
                </button>
              );
            })}
      </div>
    </div>
  );
}
