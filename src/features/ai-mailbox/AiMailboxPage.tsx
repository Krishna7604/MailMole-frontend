import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon, PlusIcon, SunIcon, TargetIcon } from '@phosphor-icons/react';
import { isChatOff, useConversations, useCreateConversation, useDeleteConversation } from '../../lib/api/conversations';
import { useTrackers } from '../../lib/api/trackers';
import SidePanel from '../../components/ui/SidePanel';
import ThreadChatView from '../mailbox/components/ThreadChatView';
import TrackerView from '../trackers/TrackerView';
import AskChat from './AskChat';
import ChatPanel from './ChatPanel';
import TodayBoard from './TodayBoard';
import SessionMenu from './SessionMenu';

/** What fills the big section: a chat session (null = new chat), a tracker's list, or Today. */
type View = { kind: 'chat'; id: number | null } | { kind: 'tracker'; id: number } | { kind: 'today' };

/**
 * Big section: the assistant chat. The header shows the active chat and a "Previous chats" list box to switch.
 * Small section: Today and the trackers as plain rows; picking one shows its list in the big section.
 */
export default function AiMailboxPage() {
  const trackersQuery = useTrackers();
  const trackers = trackersQuery.data ?? [];
  const conversations = useConversations();
  const createConversation = useCreateConversation();
  const deleteConversation = useDeleteConversation();
  const chatOff = isChatOff(conversations.error);
  const sessions = conversations.data ?? [];

  // /app/ai-mailbox?tracker=ID opens that tracker (the Mailbox's Track button links here).
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<View>(() => {
    const t = Number(params.get('tracker'));
    return t ? { kind: 'tracker', id: t } : { kind: 'chat', id: null };
  });
  const [openThreadId, setOpenThreadId] = useState<number | null>(null);
  // The chat panel remounts only when the user picks another chat, not when a new chat gets its id mid-answer.
  const [chatSlot, setChatSlot] = useState(0);
  const [landed, setLanded] = useState(false);
  // The chat to return to from a tracker or Today.
  const [lastChat, setLastChat] = useState<number | null>(null);
  useEffect(() => {
    if (view.kind === 'chat') setLastChat(view.id);
  }, [view]);
  const openChat = (id: number | null) => {
    setLanded(true); // the user chose; don't jump to the latest chat when the list arrives
    setChatSlot((n) => n + 1);
    setView({ kind: 'chat', id });
  };

  useEffect(() => {
    if (params.has('tracker')) setParams({}, { replace: true });
  }, [params, setParams]);

  // Land on the latest chat once the list arrives, instead of an empty new one.
  useEffect(() => {
    if (landed || !conversations.isSuccess) return;
    setLanded(true);
    if (view.kind === 'chat' && view.id === null && sessions[0]) {
      setChatSlot((n) => n + 1);
      setView({ kind: 'chat', id: sessions[0].id });
    }
  }, [landed, conversations.isSuccess, sessions, view]);

  // A deleted tracker or chat falls back to a new chat.
  useEffect(() => {
    // Only on a settled list: a tracker created a moment ago isn't in the list until the refetch lands.
    if (trackersQuery.isFetching || !trackersQuery.isSuccess) return;
    if (view.kind === 'tracker' && !trackers.some((t) => t.id === view.id)) setView({ kind: 'chat', id: null });
  }, [trackers, view, trackersQuery.isFetching, trackersQuery.isSuccess]);

  // SessionMenu asks "Delete?" first, so this deletes straight away.
  const removeSession = (id: number) => {
    deleteConversation.mutate(id, {
      onSuccess: () => {
        if (view.kind === 'chat' && view.id === id) openChat(null);
      },
    });
  };

  const qc = useQueryClient();
  const ensureConversation = async () => {
    const c = await createConversation.mutateAsync();
    // A brand-new chat has no history; don't fetch it mid-answer (Vortex would show the running turn as unanswered).
    qc.setQueryData(['conversation', c.id], []);
    setView({ kind: 'chat', id: c.id });
    return c.id;
  };

  const onTracked = (t: { id: number }) => setView({ kind: 'tracker', id: t.id });
  const isChat = view.kind === 'chat';

  return (
    <>
      <div className="flex h-full flex-col-reverse overflow-hidden md:flex-row">
        {/* Big section: chat sessions */}
        <section aria-label="Assistant" className="flex min-h-0 min-w-0 flex-1 flex-col bg-white dark:bg-slate-900">
          {!chatOff && (
            <div className="flex items-center gap-2 border-b border-slate-900/[0.08] px-3 py-2 dark:border-white/10">
              <SessionMenu
                sessions={sessions}
                activeId={isChat ? view.id : null}
                chatOnScreen={isChat}
                loading={conversations.isLoading}
                onSelect={(id) => openChat(id)}
                onDelete={removeSession}
                deletingId={deleteConversation.isPending ? (deleteConversation.variables ?? null) : null}
              />
              <button
                type="button"
                onClick={() => openChat(null)}
                className="flex flex-shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 transition-[background-color,transform] duration-150 hover:bg-brand-50 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-300 dark:hover:bg-brand-400/10"
              >
                <PlusIcon className="h-4 w-4" aria-hidden="true" /> New chat
              </button>
            </div>
          )}

          <div key={view.kind === 'chat' ? `chat-${chatSlot}` : `${view.kind}-${view.kind === 'tracker' ? view.id : ''}`} className="animate-view-in flex min-h-0 flex-1 flex-col">
            {view.kind !== 'chat' && !chatOff && (
              <div className="border-b border-slate-900/[0.08] px-3 py-1.5 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => openChat(lastChat !== null && sessions.some((c) => c.id === lastChat) ? lastChat : null)}
                  className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-slate-600 transition-[background-color,transform] duration-150 hover:bg-slate-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" /> Back to chat
                </button>
              </div>
            )}
            {view.kind === 'tracker' ? (
              <TrackerView key={view.id} trackerId={view.id} onOpenThread={setOpenThreadId} onDeleted={() => openChat(lastChat !== null && sessions.some((c) => c.id === lastChat) ? lastChat : null)} />
            ) : view.kind === 'today' ? (
              <div className="min-h-0 flex-1"><TodayBoard /></div>
            ) : chatOff ? (
              <AskChat onOpenThread={setOpenThreadId} onTracked={onTracked} />
            ) : (
              <ChatPanel key={chatSlot} conversationId={view.id} ensureConversation={ensureConversation} onOpenThread={setOpenThreadId} onTracked={onTracked} />
            )}
          </div>
        </section>

        {/* Small section: Today and trackers, one row each */}
        <nav aria-label="Today and trackers" className="flex max-h-56 flex-shrink-0 flex-col overflow-y-auto border-b border-slate-900/[0.08] bg-slate-50 md:max-h-none md:w-72 md:border-b-0 md:border-l dark:border-white/10 dark:bg-slate-950">
          <ul className="p-2">
            <li>
              <SideRow active={view.kind === 'today'} onClick={() => setView({ kind: 'today' })} icon={<SunIcon className="h-4 w-4" aria-hidden="true" />}>
                Today
              </SideRow>
            </li>
          </ul>
          <p className="px-4 pt-1 text-xs font-medium text-slate-500 dark:text-slate-400">Trackers</p>
          <ul className="p-2">
            {trackers.map((t) => (
              <li key={t.id}>
                <SideRow
                  active={view.kind === 'tracker' && view.id === t.id}
                  dim={t.status === 'PAUSED' || t.expired}
                  onClick={() => setView({ kind: 'tracker', id: t.id })}
                  icon={<TargetIcon className="h-4 w-4" aria-hidden="true" />}
                  badge={t.newCount > 0 && !(view.kind === 'tracker' && view.id === t.id) ? t.newCount : undefined}
                >
                  {t.name}
                </SideRow>
              </li>
            ))}
            {trackers.length === 0 && (
              <li className="px-2 py-1 text-xs text-slate-500 dark:text-slate-400">When an answer lists mail, press Track to keep that list here.</li>
            )}
          </ul>
        </nav>
      </div>

      {openThreadId !== null && (
        <SidePanel label="Thread" onClose={() => setOpenThreadId(null)}>
          {(close) => <ThreadChatView threadId={openThreadId} onClose={close} />}
        </SidePanel>
      )}
    </>
  );
}

function SideRow({ active, dim, onClick, icon, badge, children }: { active: boolean; dim?: boolean; onClick: () => void; icon: React.ReactNode; badge?: number; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
        active ? 'bg-white font-medium text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-50' : `${dim ? 'opacity-60 ' : ''}text-slate-700 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800/60`
      }`}
    >
      <span className="flex-shrink-0 text-slate-500 dark:text-slate-400">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {badge !== undefined && (
        <span className="font-tabular rounded-full bg-brand-600 px-1.5 text-[11px] font-medium text-white dark:bg-brand-400 dark:text-slate-950" aria-label={`${badge} new`}>{badge}</span>
      )}
    </button>
  );
}
