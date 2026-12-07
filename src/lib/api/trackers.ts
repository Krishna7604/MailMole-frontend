import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

export type TrackerKind = 'NONE' | 'EXPENSE' | 'DEADLINE' | 'CUSTOM';

/** Same fields the Mailbox filter bar uses. */
export interface TrackerFilter {
  q?: string;
  from?: string;
  label?: string;
  /** One tag, exact (the Mailbox tag filter). */
  tag?: string;
  after?: string;
  before?: string;
  accountId?: number;
  /** The assistant's search (from a chat answer): scored, best match first. */
  keywords?: string[];
  senders?: string[];
  topics?: string[];
}

export interface Tracker {
  id: number;
  name: string;
  filter: TrackerFilter;
  extractKind: TrackerKind;
  extractPrompt: string | null;
  endsAt: string | null;
  status: 'ACTIVE' | 'PAUSED';
  expired: boolean;
  total: number;
  newCount: number;
  createdAt: string;
}

export interface ExtractedData {
  amount?: number;
  currency?: string;
  direction?: 'in' | 'out';
  who?: string;
  date?: string;
  due?: string;
  what?: string;
  note?: string;
}

export interface TrackerThreadRow {
  threadId: number;
  subject: string;
  from: string;
  snippet: string;
  lastActivityAt: string;
  unread: boolean;
  data: ExtractedData | null;
}

export interface TrackerDetail {
  tracker: Tracker;
  summary: { kind: TrackerKind; total: number; line: string };
  threads: TrackerThreadRow[];
}

export interface CreateTrackerInput {
  name: string;
  filter: TrackerFilter;
  extractKind: TrackerKind;
  extractPrompt?: string;
  endsAt?: string;
}

export type UpdateTrackerInput = Partial<Omit<CreateTrackerInput, 'endsAt'>> & { endsAt?: string | null; status?: 'ACTIVE' | 'PAUSED' };

type RawTracker = Omit<Tracker, 'id'> & { id: string };

const toTracker = (t: RawTracker): Tracker => ({ ...t, id: Number(t.id) });

/** Query-string for the Mailbox page: what "Show more" and "Open in Mailbox" link to. */
export function mailboxLink(f: TrackerFilter): string {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.from) p.set('from', f.from);
  if (f.tag) p.set('tag', f.tag);
  if (f.after) p.set('after', f.after);
  if (f.before) p.set('before', f.before);
  if (f.keywords?.length) p.set('keywords', f.keywords.join(','));
  if (f.senders?.length) p.set('senders', f.senders.join(','));
  if (f.topics?.length) p.set('topics', f.topics.join(','));
  return `/app/mailbox?${p.toString()}`;
}

export const useTrackers = () =>
  useQuery<Tracker[]>({
    queryKey: ['trackers'],
    queryFn: async () => (await apiClient.get<{ trackers: RawTracker[] }>('/trackers')).trackers.map(toTracker),
  });

export const useTracker = (id: number | null) =>
  useQuery<TrackerDetail>({
    queryKey: ['tracker', id],
    enabled: id !== null,
    queryFn: async () => {
      const d = await apiClient.get<{ tracker: RawTracker; summary: TrackerDetail['summary']; threads: (Omit<TrackerThreadRow, 'threadId'> & { threadId: string })[] }>(`/trackers/${id}`);
      return { tracker: toTracker(d.tracker), summary: d.summary, threads: d.threads.map((t) => ({ ...t, threadId: Number(t.threadId) })) };
    },
  });

const useRefresh = () => {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['trackers'] });
    void qc.invalidateQueries({ queryKey: ['tracker'] });
  };
};

export const useCreateTracker = () => {
  const refresh = useRefresh();
  return useMutation<Tracker, Error, CreateTrackerInput>({
    mutationFn: async (input) => toTracker(await apiClient.post<RawTracker>('/trackers', input)),
    onSuccess: refresh,
  });
};

export const useUpdateTracker = () => {
  const refresh = useRefresh();
  return useMutation<Tracker, Error, { id: number; patch: UpdateTrackerInput }>({
    mutationFn: async ({ id, patch }) => toTracker(await apiClient.patch<RawTracker>(`/trackers/${id}`, patch)),
    onSuccess: refresh,
  });
};

export const useDeleteTracker = () => {
  const refresh = useRefresh();
  return useMutation<void, Error, number>({
    mutationFn: async (id) => {
      await apiClient.delete<void>(`/trackers/${id}`);
    },
    onSuccess: refresh,
  });
};

/** Opening a tracker clears its "new" badge. */
export const useMarkTrackerViewed = () => {
  const qc = useQueryClient();
  return useMutation<void, Error, number>({
    mutationFn: async (id) => {
      await apiClient.post<unknown>(`/trackers/${id}/viewed`, {});
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['trackers'] }),
  });
};

export const useExcludeThread = () => {
  const refresh = useRefresh();
  return useMutation<void, Error, { id: number; threadId: number; excluded: boolean }>({
    mutationFn: async ({ id, threadId, excluded }) => {
      if (excluded) await apiClient.post<unknown>(`/trackers/${id}/exclusions`, { threadId: String(threadId) });
      else await apiClient.delete<void>(`/trackers/${id}/exclusions/${threadId}`);
    },
    onSuccess: refresh,
  });
};
