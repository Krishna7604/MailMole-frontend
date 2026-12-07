import { useInfiniteQuery, useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { apiClient } from './client';
import type {
  EmailThread,
  EmailMessage,
  EmailAddress,
  EmailAttachment,
  ThreadFilter,
  ThreadChip,
  ThreadAction,
  SendMessageRequest,
} from '../../types/threads';

// ---------------------------------------------------------------------------
// Backend contract shapes (mailmole-backend: MailService.listThreads /
// getThread). The UI works with EmailThread/EmailMessage; these mappers are
// the single place that translates — see docs/api.md.
// ---------------------------------------------------------------------------

interface BackendAttachment {
  id: number;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storageRef: string;
}

interface BackendThread {
  id: number;
  subject: string;
  normalizedSubject: string | null;
  participantEmails: string[];
  messageCount: number;
  unreadCount: number;
  aiLabels: string[];
  tagsAt?: string | null;
  summary: string | null;
  hasRestricted?: boolean;
  isStarred?: boolean;
  externalUrl?: string | null;
  snoozedUntil?: string | null;
  matchScore?: number;
  lastActivityAt: string;
  snippet: string | null;
  hasAttachments: boolean;
  providerThreadIds: string[];
}

interface BackendMessage {
  id: number;
  threadId: number;
  accountId: number;
  providerMessageId: string;
  fromEmail: string;
  fromName: string | null;
  toEmails: string[];
  ccEmails: string[];
  bccEmails: string[];
  subject: string;
  snippet: string | null;
  bodyHtml: string | null;
  bodyText: string | null;
  sentAt: string | null;
  internalDate: string | null;
  createdAt: string;
  labels: string[];
  hasAttachments: boolean;
  isRead: boolean;
  status: string;
  externalUrl?: string | null;
  attachments?: BackendAttachment[];
}

interface BackendContact {
  email: string;
  name: string | null;
}

interface ThreadsListResponse {
  threads: BackendThread[];
  total: number;
  page: number;
  limit: number;
}

interface ThreadDetailResponse {
  thread: BackendThread;
  messages: BackendMessage[];
  participants: BackendContact[];
  hasRestricted?: boolean;
}

const toAddr = (address: string, name?: string | null): EmailAddress => ({
  name: name ?? '',
  address,
});

function mapMessage(m: BackendMessage): EmailMessage {
  return {
    id: m.id,
    threadId: m.threadId,
    messageId: m.providerMessageId,
    accountId: m.accountId,
    from: [toAddr(m.fromEmail, m.fromName)],
    to: m.toEmails.map((a) => toAddr(a)),
    cc: m.ccEmails.map((a) => toAddr(a)),
    bcc: m.bccEmails.map((a) => toAddr(a)),
    subject: m.subject,
    body: m.bodyText ?? '',
    htmlBody: m.bodyHtml ?? undefined,
    date: m.sentAt ?? m.internalDate ?? m.createdAt,
    // Local read state from our DB (set on open). Provider UNREAD labels
    // are tracked separately — see the "Mark read in mail" flow.
    isRead: m.isRead,
    isStarred: m.labels.includes('STARRED'),
    labels: m.labels,
    externalUrl: m.externalUrl ?? null,
    attachments: (m.attachments ?? []).map((a) => ({
      id: a.id,
      filename: a.filename,
      contentType: a.mimeType,
      size: a.sizeBytes,
      url: `/api/messages/${m.id}/attachments/${a.id}`,
    })),
    inReplyTo: undefined,
    references: undefined,
  };
}

function mapThreadListItem(t: BackendThread): EmailThread {
  const unreadCount = t.unreadCount ?? 0;
  return {
    id: t.id,
    // Unknown at list level (list isn't account-scoped); 0 is falsy like
    // the old '' so `thread.accountId || accountId` fallbacks keep working.
    accountId: 0,
    subject: t.subject,
    from: t.participantEmails.slice(0, 1).map((a) => toAddr(a)),
    to: [],
    date: t.lastActivityAt,
    snippet: t.snippet ?? '',
    // Local read state (backend Thread.unreadCount): zeroed on open/read,
    // incremented on new incoming mail. Independent of provider labels.
    isRead: unreadCount === 0,
    isStarred: t.isStarred ?? false,
    snoozedUntil: t.snoozedUntil ?? null,
    externalUrl: t.externalUrl ?? null,
    labels: [],
    messageCount: t.messageCount,
    unreadCount,
    aiLabels: t.aiLabels ?? [],
    tagsAt: t.tagsAt ?? null,
    summary: t.summary ?? null,
    hasRestricted: t.hasRestricted ?? false,
    matchScore: t.matchScore,
    messages: [],
    participants: t.participantEmails.map((a) => toAddr(a)),
  };
}

function mapThreadDetail(d: ThreadDetailResponse): EmailThread {
  const messages = d.messages.map(mapMessage);
  const first = messages[0];
  const unreadCount = d.thread.unreadCount ?? 0;
  return {
    ...mapThreadListItem(d.thread),
    accountId: first?.accountId ?? 0,
    from: first?.from ?? [],
    to: first?.to ?? [],
    date: first?.date ?? d.thread.lastActivityAt,
    isRead: unreadCount === 0,
    unreadCount,
    hasRestricted: d.hasRestricted ?? false,
    isStarred: messages.some((m) => m.isStarred),
    externalUrl: [...messages].reverse().find((m) => m.externalUrl)?.externalUrl ?? null,
    labels: first?.labels ?? [],
    messages,
    participants: d.participants.map((p) => toAddr(p.email, p.name)),
  };
}

// Get threads with filtering (params mirror backend QueryThreadsDto).
// placeholderData keeps the previous page visible while the filter changes
// (no blank-spinner flash); refetchInterval is the polling fallback for new
// mail when the socket is down — realtime invalidates instantly when live.
export const useThreads = (filters: ThreadFilter = {}) => {
  return useQuery({
    queryKey: ['threads', filters],
    queryFn: async () => {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined) {
          queryParams.append(key, String(value));
        }
      });

      const queryString = queryParams.toString();
      const endpoint = `/threads${queryString ? `?${queryString}` : ''}`;

      const response = await apiClient.get<ThreadsListResponse>(endpoint);
      return {
        threads: response.threads.map(mapThreadListItem),
        total: response.total,
        page: response.page,
        limit: response.limit,
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    refetchInterval: 120_000,
  });
};

const THREAD_PAGE_LIMIT = 20;

interface InfiniteThreadsData {
  threads: EmailThread[];
  total: number;
}

// Infinite variant for the virtualized list: pages accumulate, the sentinel
// at the bottom loads more. Same backend endpoint, page by page.
export const useInfiniteThreads = (filters: Omit<ThreadFilter, 'page' | 'limit'> = {}) => {
  // Strip page/limit from the key — they live in pageParam, not the filter.
  const { page: _page, limit: _limit, ...keyFilters } = filters as ThreadFilter;
  return useInfiniteQuery<InfiniteThreadsData>({
    queryKey: ['threads', 'infinite', keyFilters],
    queryFn: async ({ pageParam }) => {
      const queryParams = new URLSearchParams();
      Object.entries(keyFilters).forEach(([key, value]) => {
        if (value !== undefined) {
          queryParams.append(key, String(value));
        }
      });
      const page = typeof pageParam === 'number' ? pageParam : 1;
      queryParams.append('page', String(page));
      queryParams.append('limit', String(THREAD_PAGE_LIMIT));

      const response = await apiClient.get<ThreadsListResponse>(`/threads?${queryParams.toString()}`);
      return {
        threads: response.threads.map(mapThreadListItem),
        total: response.total,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      allPages.flatMap((p) => p.threads).length < lastPage.total
        ? allPages.length + 1
        : undefined,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    refetchInterval: 120_000,
  });
};

// Get a specific thread, optionally scoped to one account's messages
// (per-account side panel — see MailboxPage).
export const useThread = (threadId: number, accountId?: number) => {
  return useQuery<EmailThread>({
    queryKey: ['thread', threadId, accountId ?? null],
    queryFn: async () => {
      const endpoint = accountId ? `/threads/${threadId}?accountId=${accountId}` : `/threads/${threadId}`;
      const response = await apiClient.get<ThreadDetailResponse>(endpoint);
      return mapThreadDetail(response);
    },
    enabled: Number.isInteger(threadId),
  });
};

// Mark thread as read
export const useMarkThreadRead = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, { threadId: number; accountId?: number }>({
    mutationFn: async ({ threadId, accountId }) => {
      const endpoint = accountId
        ? `/threads/${threadId}/read?accountId=${accountId}`
        : `/threads/${threadId}/read`;
      await apiClient.patch<void>(endpoint, {});
    },
    onSuccess: (_, { threadId, accountId }) => {
      // Update the thread in cache
      queryClient.setQueryData<EmailThread>(['thread', threadId, accountId ?? null], (old) => {
        if (old) {
          return { ...old, isRead: true };
        }
        return old;
      });

      // Invalidate threads list to update read status
      queryClient.invalidateQueries({ queryKey: ['threads'] });
    },
  });
};

// Archive / trash / star / read / snooze for one or many threads in one call.
// Per-thread failures come back in `failed` (the call itself still succeeds),
// so callers decide how to report a partial result.
export interface ThreadActionResult {
  updated: string[];
  failed: { threadId: string; error: string }[];
}

export interface ThreadActionRequest {
  threadIds: number[];
  action: ThreadAction;
  /** ISO time, required for `snooze`. */
  until?: string;
  accountId?: number;
}

export const useThreadAction = () => {
  const queryClient = useQueryClient();
  return useMutation<ThreadActionResult, Error, ThreadActionRequest>({
    mutationFn: async (req) => {
      const result = await apiClient.post<ThreadActionResult>('/threads/actions', {
        threadIds: req.threadIds.map(String),
        action: req.action,
        until: req.until,
        accountId: req.accountId !== undefined ? String(req.accountId) : undefined,
      });
      if (result.failed.length > 0 && result.updated.length === 0) {
        throw new Error(result.failed[0].error || 'That didn’t go through — try again.');
      }
      return result;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['triage'] });
      queryClient.invalidateQueries({ queryKey: ['threads'] });
      queryClient.invalidateQueries({ queryKey: ['thread'] });
    },
  });
};

// Fetch an attachment's bytes (authenticated) and either save it or open it.
export async function openAttachment(att: EmailAttachment, mode: 'download' | 'view'): Promise<void> {
  const path = att.url.replace(/^\/api/, '');
  const blob = await apiClient.getBlob(mode === 'view' ? `${path}?inline=1` : path);
  const typed = mode === 'view' ? new Blob([blob], { type: att.contentType }) : blob;
  const url = URL.createObjectURL(typed);
  if (mode === 'view') {
    window.open(url, '_blank', 'noopener');
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = att.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Types the browser can safely show in a tab (matches the backend's inline allow-list). */
export const canPreviewAttachment = (contentType: string): boolean =>
  /^(image\/(png|jpe?g|gif|webp)|application\/pdf|text\/plain)$/i.test(contentType);

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Couldn’t read ${file.name}.`));
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.readAsDataURL(file);
  });

// AI classify (labels + chips). Chips are not persisted — they arrive in
// this response and are merged into the thread cache (see onSuccess).
export interface ClassifyResponse {
  labels: string[];
  chips: ThreadChip[];
  skipped?: string;
}

export const useClassifyThread = () => {
  const queryClient = useQueryClient();

  return useMutation<ClassifyResponse, Error, number>({
    // Keyed so thread rows can show a tag skeleton while their thread is being tagged.
    mutationKey: ['classify'],
    mutationFn: async (threadId) => {
      return apiClient.post<ClassifyResponse>(`/threads/${threadId}/classify`, {});
    },
    onSuccess: (data, threadId) => {
      queryClient.setQueriesData<EmailThread>({ queryKey: ['thread'] }, (old) => {
        if (old && old.id === threadId) {
          // A skipped run that failed transiently (llm-error) leaves tagsAt unset, so it retries next open.
          return { ...old, aiLabels: data.labels, chips: data.chips, tagsAt: data.skipped === 'llm-error' ? old.tagsAt : new Date().toISOString() };
        }
        return old;
      });
      queryClient.invalidateQueries({ queryKey: ['threads'] });
      queryClient.invalidateQueries({ queryKey: ['tags'] });
    },
  });
};
// Thread summary streaming (POST SSE — EventSource can't POST).
export type SummaryEvent =
  | { type: 'text'; text: string }
  /** Discard the text received so far (the server is regenerating it). */
  | { type: 'reset' }
  | { type: 'cached'; summary: string; model: string }
  | { type: 'error'; message: string };

export async function streamThreadSummary(
  threadId: number,
  onEvent: (e: SummaryEvent) => void,
  force = false,
): Promise<void> {
  const response = await apiClient.postStream(
    `/threads/${threadId}/summarize${force ? '?force=true' : ''}`,
    {},
  );
  if (!response.body) throw new Error('Empty stream body');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const parts = buf.split('\n\n');
    buf = parts.pop() ?? '';
    for (const part of parts) {
      const line = part.split('\n').find((l) => l.startsWith('data:'));
      if (!line) continue;
      try {
        onEvent(JSON.parse(line.slice(5).trim()) as SummaryEvent);
      } catch {
        // partial frame — wait for more bytes
      }
    }
  }
}

// Send a new message (maps the UI request onto backend SendMessageDto).
// Optimistic: the reply bubble appears instantly with a SENDING state;
// on failure the cache rolls back and the composer keeps its content so
// nothing is lost — the error surfaces at the send button, with retry.
export const useSendMessage = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, SendMessageRequest>({
    mutationFn: async (data) => {
      const attachments = await Promise.all(
        (data.attachments ?? []).map(async (f) => ({
          filename: f.name,
          mimeType: f.type || 'application/octet-stream',
          contentBase64: await fileToBase64(f),
        })),
      );
      await apiClient.post<void>('/messages/send', {
        accountId: data.accountId,
        to: data.to,
        cc: data.cc,
        bcc: data.bcc,
        subject: data.subject,
        bodyHtml: data.htmlBody ?? `<p>${data.body}</p>`,
        threadId: data.threadId,
        attachments: attachments.length ? attachments : undefined,
      });
    },
    onMutate: async (data) => {
      const tid = data.threadId;
      if (!tid) return undefined;
      const accountId = data.accountId;
      await queryClient.cancelQueries({ queryKey: ['thread', tid] });
      const previous: Array<[unknown[], EmailThread | undefined]> = [];
      queryClient.setQueriesData<EmailThread>(
        { queryKey: ['thread', tid] },
        (old) => {
          if (!old) return old;
          previous.push([['thread', tid, accountId ?? null], old]);
          const optimistic: EmailMessage = {
            // Negative timestamp can never collide with a real row id.
            id: -Date.now(),
            threadId: tid,
            messageId: '',
            accountId,
            from: [{ name: '', address: 'me' }],
            to: data.to.map((a) => ({ name: '', address: a })),
            subject: data.subject,
            body: data.body,
            htmlBody: data.htmlBody ?? `<p>${data.body}</p>`,
            date: new Date().toISOString(),
            isRead: true,
            isStarred: false,
            labels: ['SENT'],
            attachments: (data.attachments ?? []).map((f, i) => ({
              id: -(i + 1),
              filename: f.name,
              contentType: f.type,
              size: f.size,
              url: '',
            })),
          };
          return { ...old, messages: [...old.messages, optimistic] };
        },
      );
      return { previous };
    },
    onError: (_err, _variables, context) => {
      // Roll back the optimistic bubble; the composer content is untouched
      // (ThreadChatView only clears on success) so the user can retry.
      const ctx = context as { previous?: Array<[unknown[], EmailThread | undefined]> } | undefined;
      ctx?.previous?.forEach(([key, value]) => {
        queryClient.setQueryData(key, value);
      });
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['threads'] });
      queryClient.invalidateQueries({ queryKey: ['thread'] });
    },
  });
};
