import { useEffect, useRef, useState } from 'react';
import { ArrowClockwiseIcon, PaperPlaneTiltIcon, XIcon } from '@phosphor-icons/react';
import { useCategories, useChat, useDeleteCategory, useCategorySummary } from '../../lib/api/aiMailbox';
import type { ChatTurn, SearchHit } from '../../lib/api/aiMailbox';
import SidePanel from '../../components/ui/SidePanel';
import ThreadList from '../mailbox/components/ThreadList';
import ThreadChatView from '../mailbox/components/ThreadChatView';

const GREETING: ChatTurn = {
 role: 'assistant',
 content: 'Ask me anything about your mail — show me a topic and I will keep a tab for it, or just ask me to look something up.',
};

interface Turn extends ChatTurn {
 results?: SearchHit[];
}

export default function AskPage() {
 const { data: categories = [], isLoading: catsLoading } = useCategories();
 const { mutate: sendChat, isPending: chatting } = useChat();
 const { mutate: deleteCategory } = useDeleteCategory();
 const { mutate: regenSummary, isPending: summarizing } = useCategorySummary();

 const [turns, setTurns] = useState<Turn[]>([GREETING]);
 const [input, setInput] = useState('');
  const [selectedTab, setSelectedTab] = useState<number | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<number | null>(null);
 const bottomRef = useRef<HTMLDivElement>(null);

 useEffect(() => {
  bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
 }, [turns, chatting]);

 // If the selected tab was deleted, fall back to the empty pane.
 useEffect(() => {
  if (selectedTab !== null && !categories.some((c) => c.id === selectedTab)) {
   setSelectedTab(null);
  }
 }, [categories, selectedTab]);

 const send = (e?: React.FormEvent) => {
  e?.preventDefault();
  const content = input.trim();
  if (!content || chatting) return;
  const next: Turn[] = [...turns, { role: 'user' as const, content }];
  setTurns(next);
  setInput('');
  sendChat(next, {
   onSuccess: (res) => {
    setTurns([...next, { role: 'assistant', content: res.reply, results: res.results }]);
    if (res.selected) {
     const match = res.categories.find((c) => c.name === res.selected);
     if (match) setSelectedTab(match.id);
    }
   },
   onError: () => {
    setTurns([...next, { role: 'assistant', content: 'Something went wrong — try again.' }]);
   },
  });
 };

  const removeCategory = (id: number, name: string) => {
  if (!window.confirm(`Delete the "${name}" tab? Your mail stays untouched.`)) return;
  deleteCategory(id);
 };

 const active = categories.find((c) => c.id === selectedTab);

 return (
  <>
   <div className="flex h-full flex-col">
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
     {/* Chat panel */}
     <div className="flex h-[42%] flex-col border-b border-slate-900/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 md:h-auto md:w-96 md:flex-shrink-0 md:border-b-0 md:border-r">
      <div className="flex items-center gap-2 border-b border-slate-900/[0.08] dark:border-white/10 px-5 py-3">
       <h2 className="text-base font-medium text-slate-900 dark:text-slate-50">AI mailbox</h2>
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
         {t.results && t.results.length > 0 && (
          <div className="mt-2 space-y-1.5">
           {t.results.map((hit) => (
            <button
             key={hit.threadId}
             type="button"
             onClick={() => setSelectedThreadId(hit.threadId)}
             className="card lift block w-full px-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
             <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100 ">{hit.subject}</p>
             <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400 ">
              {hit.from} · {hit.snippet}
             </p>
            </button>
           ))}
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
      <form onSubmit={send} className="flex items-center gap-2 border-t border-slate-900/[0.08] dark:border-white/10 p-3">
       <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Bank mail from last month"
        aria-label="Ask the AI mailbox"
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
     </div>

     {/* Results pane — empty until the chat grows tabs */}
     <div className="flex min-h-0 flex-1 flex-col bg-white dark:bg-slate-900">
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-900/[0.08] dark:border-white/10 px-4 py-2">
       {catsLoading ? (
        <div className="h-8 w-24 animate-skeleton rounded-lg bg-slate-100 dark:bg-slate-800 " />
       ) : categories.length === 0 ? (
        <p className="px-2 py-1.5 text-xs text-slate-500 dark:text-slate-400 ">No tabs yet. Ask the chat for mail by topic.</p>
       ) : (
        categories.map((c) => (
         <div
          key={c.id}
          className={`flex flex-shrink-0 items-center rounded-lg transition-colors duration-150 ease-[var(--ease-spring)] ${
           selectedTab === c.id ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-50' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
         >
          <button
           type="button"
           onClick={() => {
            setSelectedTab(c.id);
            setSelectedThreadId(null);
           }}
           className="rounded-lg py-1.5 pl-3 pr-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
           {c.name}
           <span className={`ml-1.5 text-xs ${'text-slate-500 dark:text-slate-400'}`}>
            {c.threadCount}
           </span>
          </button>
          <button
           type="button"
           onClick={() => removeCategory(c.id, c.name)}
           title={`Delete "${c.name}"`}
           aria-label={`Delete category ${c.name}`}
           className={`mr-1 flex h-6 w-6 items-center justify-center rounded-md transition-colors duration-150 ease-[var(--ease-spring)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
            'hover:bg-slate-200 dark:hover:bg-slate-700'
           }`}
          >
           <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
         </div>
        ))
       )}
      </div>

      {active && (
       <div className="border-b border-slate-900/[0.08] dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 px-5 py-3">
        {active.summary ? (
         <p className="text-sm text-slate-700 dark:text-slate-200 ">{active.summary}</p>
        ) : (
         <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-slate-500 dark:text-slate-400 ">No summary yet for “{active.name}”</p>
          <button
           type="button"
           onClick={() => regenSummary(active.id)}
           disabled={summarizing}
           className="card lift flex-shrink-0 items-center gap-1 !px-3 !py-2 text-xs font-medium text-slate-700 disabled:opacity-50 dark:text-slate-200"
          >
           <ArrowClockwiseIcon className={`h-3.5 w-3.5 ${summarizing ? 'animate-spin' : ''}`} aria-hidden="true" />
           {summarizing ? 'Summarizing…' : 'Summarize'}
          </button>
         </div>
        )}
       </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col">
       {active ? (
        <ThreadList
         accountId={null}
         categoryId={active.id}
         selectedThreadId={selectedThreadId}
         onSelectThread={setSelectedThreadId}
        />
       ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                  <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 ">Nothing here yet</h3>
         <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400 ">
          Ask the chat for mail by topic. Each answer adds a tab.
         </p>
        </div>
       )}
      </div>
     </div>
    </div>
   </div>

   {selectedThreadId && (
    <SidePanel label="Thread" onClose={() => setSelectedThreadId(null)}>
     {(close) => <ThreadChatView threadId={selectedThreadId} onClose={close} />}
    </SidePanel>
   )}
  </>
 );
}
