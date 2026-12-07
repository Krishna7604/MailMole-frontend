import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, HttpError } from './client';

// The mailbox assistant chat: sessions with history, answers streamed as events.
// The backend runs it on the AI platform; the browser only sees these routes.

export interface Conversation {
  id: number;
  title: string | null;
  lastActivityAt: string;
  createdAt: string;
}

export interface ChatCard {
  threadId: number;
  subject: string;
  from: string;
  snippet: string;
  lastActivityAt: string;
  unread: boolean;
}

/** The search behind a set of cards: what "Show all in Mailbox" opens and "Track" saves. */
export interface CardFilter {
  keywords?: string[];
  senders?: string[];
  topics?: string[];
  after?: string;
  before?: string;
  unread?: boolean;
}

export interface ChatCards {
  kind: 'messages';
  threads: ChatCard[];
  filter?: CardFilter;
}

export interface ChatMessage {
  turn: number;
  role: 'user' | 'assistant';
  content: string | null;
  failed?: boolean;
  cards?: ChatCards[];
  at: string;
}

export type ChatEvent =
  | { type: 'text'; text: string }
  | { type: 'reset' }
  | ({ type: 'cards' } & ChatCards)
  | { type: 'done'; ok: boolean; turn: number; text: string }
  | { type: 'error'; code: 'BUSY' | 'UNAVAILABLE' };

type Raw<T> = Omit<T, 'id'> & { id: string };
const toConversation = (c: Raw<Conversation>): Conversation => ({ ...c, id: Number(c.id) });

/** True when the server says streaming chat is switched off (503): the page falls back to one-shot Ask. */
export const isChatOff = (e: unknown): boolean => e instanceof HttpError && e.status === 503;

export const useConversations = () =>
  useQuery<Conversation[], Error>({
    queryKey: ['conversations'],
    retry: (n, e) => !isChatOff(e) && n < 2,
    queryFn: async () => (await apiClient.get<{ conversations: Raw<Conversation>[] }>('/ai-mailbox/conversations')).conversations.map(toConversation),
  });

export const useConversationHistory = (id: number | null) =>
  useQuery<ChatMessage[]>({
    queryKey: ['conversation', id],
    enabled: id !== null,
    staleTime: Infinity,
    queryFn: async () => (await apiClient.get<{ messages: ChatMessage[] }>(`/ai-mailbox/conversations/${id}/messages`)).messages,
  });

export const useCreateConversation = () => {
  const qc = useQueryClient();
  return useMutation<Conversation, Error, void>({
    mutationFn: async () => toConversation(await apiClient.post<Raw<Conversation>>('/ai-mailbox/conversations', {})),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
};

export const useDeleteConversation = () => {
  const qc = useQueryClient();
  return useMutation<void, Error, number>({
    mutationFn: async (id) => {
      await apiClient.delete<void>(`/ai-mailbox/conversations/${id}`);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
};

/** Sends one message and calls `onEvent` for every streamed event until the answer is done. */
export async function streamChatMessage(id: number, content: string, onEvent: (e: ChatEvent) => void, signal?: AbortSignal): Promise<void> {
  const response = await apiClient.postStream(`/ai-mailbox/conversations/${id}/messages`, { content }, signal);
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  const emit = (part: string) => {
    const line = part.split('\n').find((l) => l.startsWith('data:'));
    if (!line) return;
    let ev: ChatEvent;
    try {
      ev = JSON.parse(line.slice(5).trim()) as ChatEvent;
    } catch {
      return; // malformed frame: skip it
    }
    onEvent(ev); // outside the try, so a handler error is not mistaken for a bad frame
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const parts = buf.split('\n\n');
    buf = parts.pop() ?? '';
    parts.forEach(emit);
  }
  buf += decoder.decode();
  if (buf.trim()) emit(buf); // a last frame without its blank line
}
