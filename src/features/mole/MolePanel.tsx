import { useEffect, useRef, useState } from 'react';
import { PaperPlaneTiltIcon, XIcon } from '@phosphor-icons/react';
import SidePanel from '../../components/ui/SidePanel';
import { useApplyPatch, useMoleChat, useMoleHistory, useMoleUndo, useRestrictContact } from '../../lib/api/mole';
import type { MoleAction, MoleTurn } from '../../lib/api/mole';

interface Turn extends MoleTurn {
  proposal?: { patch: unknown[]; preview: string[] } | null;
  action?: MoleAction | null;
  actionDone?: string | null;
}

const STARTERS = ['Make it compact', 'Dark mode', 'Teal accent', 'Hide the accounts tab', 'Two-line previews'];

const CAPABILITIES: { title: string; examples: string }[] = [
  { title: 'Density', examples: '“make it compact” / “roomy rows”' },
  { title: 'Theme', examples: '“dark mode” / “light mode”' },
  { title: 'Accent color', examples: '“teal accent”, indigo, violet, rose, sky' },
  { title: 'Sidebar tabs', examples: '“hide the accounts tab”' },
  { title: 'Mail previews', examples: '“two-line previews”, “hide avatars”' },
  { title: 'Dashboard brief', examples: '“hide the brief”' },
  { title: 'Restricted contacts', examples: '“restrict vip@example.com”' },
];

export default function MolePanel({ onClose }: { onClose: () => void }) {
 return (
  <SidePanel label="Mole chat" onClose={onClose} width="sm:max-w-md">
   {(close) => <MoleChat onClose={close} />}
  </SidePanel>
 );
}

function MoleChat({ onClose }: { onClose: () => void }) {
 const [turns, setTurns] = useState<Turn[]>([
  { role: 'assistant', content: 'Tell me how to reshape your inbox — density, theme, colors, sidebar, previews, the brief, restricted contacts.' },
 ]);
 const [input, setInput] = useState('');
 const [showCapabilities, setShowCapabilities] = useState(false);
 const { mutate: sendChat, isPending: chatting } = useMoleChat();
 const { mutate: applyPatch, isPending: applying } = useApplyPatch();
 const { mutate: undo, isPending: undoing } = useMoleUndo();
 const { mutate: restrictContact, isPending: restricting } = useRestrictContact();
 const { data: history = [] } = useMoleHistory(true);
 const bottomRef = useRef<HTMLDivElement>(null);

 useEffect(() => {
  bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
 }, [turns, chatting]);

 const send = (e?: React.FormEvent, preset?: string) => {
  e?.preventDefault();
  const content = (preset ?? input).trim();
  if (!content || chatting) return;
  const next: Turn[] = [...turns, { role: 'user' as const, content }];
  setTurns(next);
  setInput('');
  sendChat(next.map(({ role, content: c }) => ({ role, content: c })), {
   onSuccess: (res) => {
    setTurns([
     ...next,
     {
      role: 'assistant',
      content: res.reply,
      proposal: res.patch ? { patch: res.patch, preview: res.preview } : null,
      action: res.action ?? null,
     },
    ]);
   },
   onError: () => {
    setTurns([...next, { role: 'assistant', content: 'Something went wrong — try again.' }]);
   },
  });
 };

 const apply = (patch: unknown[]) => {
  applyPatch(patch, {
   onSuccess: () => {
    setTurns((ts) => [...ts, { role: 'assistant', content: 'Applied — your view should already reflect it.' }]);
   },
   onError: (e) => {
    setTurns((ts) => [
     ...ts,
     { role: 'assistant', content: `Couldn't apply that: ${e instanceof Error ? e.message : 'unknown error'}` },
    ]);
   },
  });
 };

 const runAction = (turnIndex: number, action: NonNullable<Turn['action']>) => {
  const restricted = action.type === 'restrict_contact';
  restrictContact(
   { email: action.email, restricted },
   {
    onSuccess: (res) => {
     setTurns((ts) =>
      ts.map((t, k) =>
       k === turnIndex
        ? { ...t, actionDone: `${res.contact.email} is now ${res.contact.isRestricted ? 'restricted' : 'unrestricted'}.` }
        : t,
      ),
     );
    },
    onError: (e) => {
     setTurns((ts) =>
      ts.map((t, k) =>
       k === turnIndex
        ? { ...t, actionDone: `Couldn't do that: ${e instanceof Error ? e.message : 'unknown error'}` }
        : t,
      ),
     );
    },
   },
  );
 };

 return (
  <>
    <div className="flex items-center justify-between gap-2 border-b border-slate-900/[0.08] dark:border-white/10 px-5 py-3">
     <h2 className="text-base font-medium text-slate-900 dark:text-slate-50">Mole</h2>
     <div className="flex items-center gap-1">
      <button
       type="button"
       onClick={() => undo()}
       disabled={undoing || history.length === 0}
       title={history.length === 0 ? 'Nothing to undo yet' : 'Undo last UI change'}
       className="chip text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50"
      >
       {undoing ? 'Undoing…' : 'Undo'}
      </button>
      <button
       onClick={onClose}
       aria-label="Close Mole chat"
       className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
       <XIcon weight="regular" className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
     </div>
    </div>

    <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
     {turns.map((t, i) => (
      <div key={i}>
       <div className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
        <div
         className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
          t.role === 'user'
           ? 'rounded-br-sm bg-brand-600 text-white dark:bg-brand-400 dark:text-slate-950'
           : 'rounded-bl-sm bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
         }`}
        >
         {t.content}
        </div>
       </div>
       {t.proposal && (
        <div className="card lift mt-2 p-4">
         <p className="text-xs font-medium text-slate-500 dark:text-slate-400 ">Proposed change</p>
         <ul className="mt-1.5 space-y-1">
          {t.proposal.preview.map((line, j) => (
           <li key={j} className="text-sm text-slate-700 dark:text-slate-200">{line}</li>
          ))}
         </ul>
         <div className="mt-2.5 flex gap-2">
          <button
           type="button"
           disabled={applying}
           onClick={() => apply(t.proposal!.patch)}
           className="btn-primary !w-auto !px-3 !py-1.5 !text-xs disabled:opacity-50"
          >
           {applying ? 'Applying…' : 'Apply'}
          </button>
          <button
           type="button"
           onClick={() => setTurns((ts) => ts.filter((_, k) => k !== i))}
           className="btn-secondary !px-3 !py-1.5 !text-xs"
          >
           Discard
          </button>
         </div>
        </div>
       )}
       {t.action && !t.actionDone && (
        <div className="card lift mt-2 p-4">
         <p className="text-xs font-medium text-slate-500 dark:text-slate-400 ">Confirm contact change</p>
         <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200 ">
          {t.action.type === 'restrict_contact' ? 'Restrict' : 'Unrestrict'}{' '}
          <span className="font-medium">{t.action.email}</span>
          {t.action.type === 'restrict_contact'
           ? ' from all AI features?'
           : '. Their mail will reach AI features again.'}
         </p>
         <div className="mt-2.5 flex gap-2">
          <button
           type="button"
           disabled={restricting}
           onClick={() => runAction(i, t.action!)}
           className="btn-primary !w-auto !px-3 !py-1.5 !text-xs disabled:opacity-50"
          >
           {restricting ? 'Saving…' : t.action.type === 'restrict_contact' ? 'Restrict' : 'Unrestrict'}
          </button>
          <button
           type="button"
           onClick={() => setTurns((ts) => ts.filter((_, k) => k !== i))}
           className="btn-secondary !px-3 !py-1.5 !text-xs"
          >
           Discard
          </button>
         </div>
        </div>
       )}
       {t.actionDone && (
        <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">
         {t.actionDone}
        </div>
       )}
      </div>
     ))}
     {chatting && (
      <div className="flex justify-start">
       <div className="rounded-xl rounded-bl-sm bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm text-slate-500 dark:text-slate-400 ">
        Thinking…
       </div>
      </div>
     )}
     <div ref={bottomRef} />
    </div>

    <div className="border-t border-slate-900/[0.08] dark:border-white/10 px-4 pb-2 pt-3">
     <button
      type="button"
      onClick={() => setShowCapabilities((v) => !v)}
      aria-expanded={showCapabilities}
      className="link-action text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
     >
      {showCapabilities ? 'Hide what Mole can change' : 'What can Mole change?'}
     </button>
     {showCapabilities && (
      <ul className="mt-2 space-y-1.5">
       {CAPABILITIES.map((c) => (
        <li key={c.title} className="text-xs text-slate-600 dark:text-slate-300 ">
         <span className="font-medium text-slate-800 dark:text-slate-100">{c.title}:</span> {c.examples}
        </li>
       ))}
      </ul>
     )}
     <div className="mt-2 flex flex-wrap gap-1.5">
      {STARTERS.map((s) => (
       <button
        key={s}
        type="button"
        onClick={() => send(undefined, s)}
        disabled={chatting}
        className="chip bg-slate-100 text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-300"
       >
        {s}
       </button>
      ))}
     </div>
    </div>
    <form onSubmit={send} className="flex items-center gap-2 p-3 pt-1">
     <input
      value={input}
      onChange={(e) => setInput(e.target.value)}
      placeholder="Make the list compact"
      aria-label="Ask Mole"
      autoComplete="off"
      className="field !h-9 !px-3 !text-sm"
     />
     <button
      type="submit"
      disabled={chatting || !input.trim()}
      aria-label="Send message"
      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-brand-700 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:bg-brand-400 dark:text-slate-950 dark:hover:bg-brand-300 dark:focus-visible:ring-offset-slate-900"
     >
      <PaperPlaneTiltIcon className="h-4 w-4" aria-hidden="true" />
     </button>
    </form>
  </>
 );
}
