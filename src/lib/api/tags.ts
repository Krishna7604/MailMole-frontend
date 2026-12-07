import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { EmailThread } from '../../types/threads';

/** Palette keys the backend accepts (tags/constants/tags.constants.ts). */
export const TAG_COLORS = ['slate', 'red', 'orange', 'amber', 'lime', 'green', 'teal', 'sky', 'blue', 'violet', 'pink'] as const;
export type TagColor = (typeof TAG_COLORS)[number];

export interface Tag {
  id: string;
  name: string;
  color: TagColor;
  /** Threads carrying this tag. */
  count: number;
}

/** Same rule as the backend: letters, digits, spaces and & ' _ -, up to 40 characters. */
export const TAG_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 &'_-]{0,39}$/;
export const TAGS_PER_THREAD_MAX = 5;

// Full class strings (Tailwind only ships classes it can see written out).
// chip = tinted pill, dot = solid swatch. Text stays at 700/300 for contrast on the tint.
export const TAG_STYLES: Record<TagColor, { chip: string; dot: string }> = {
  slate: { chip: 'bg-slate-100 text-slate-700 ring-slate-500/15 dark:bg-slate-400/10 dark:text-slate-300 dark:ring-slate-400/20', dot: 'bg-slate-500' },
  red: { chip: 'bg-red-50 text-red-700 ring-red-600/15 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/20', dot: 'bg-red-500' },
  orange: { chip: 'bg-orange-50 text-orange-700 ring-orange-600/15 dark:bg-orange-400/10 dark:text-orange-300 dark:ring-orange-400/20', dot: 'bg-orange-500' },
  amber: { chip: 'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20', dot: 'bg-amber-500' },
  lime: { chip: 'bg-lime-50 text-lime-800 ring-lime-600/20 dark:bg-lime-400/10 dark:text-lime-300 dark:ring-lime-400/20', dot: 'bg-lime-500' },
  green: { chip: 'bg-green-50 text-green-700 ring-green-600/15 dark:bg-green-400/10 dark:text-green-300 dark:ring-green-400/20', dot: 'bg-green-500' },
  teal: { chip: 'bg-teal-50 text-teal-700 ring-teal-600/15 dark:bg-teal-400/10 dark:text-teal-300 dark:ring-teal-400/20', dot: 'bg-teal-500' },
  sky: { chip: 'bg-sky-50 text-sky-700 ring-sky-600/15 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/20', dot: 'bg-sky-500' },
  blue: { chip: 'bg-blue-50 text-blue-700 ring-blue-600/15 dark:bg-blue-400/10 dark:text-blue-300 dark:ring-blue-400/20', dot: 'bg-blue-500' },
  violet: { chip: 'bg-violet-50 text-violet-700 ring-violet-600/15 dark:bg-violet-400/10 dark:text-violet-300 dark:ring-violet-400/20', dot: 'bg-violet-500' },
  pink: { chip: 'bg-pink-50 text-pink-700 ring-pink-600/15 dark:bg-pink-400/10 dark:text-pink-300 dark:ring-pink-400/20', dot: 'bg-pink-500' },
};

export const tagStyle = (color: string | undefined) => TAG_STYLES[(color as TagColor) ?? 'slate'] ?? TAG_STYLES.slate;

export const useTags = () =>
  useQuery({
    queryKey: ['tags'],
    queryFn: async () => (await apiClient.get<{ tags: Tag[] }>('/tags')).tags,
    staleTime: 60_000,
  });

/** name → color, for rendering chips anywhere a thread's tag names appear. */
export const useTagColors = () => {
  const { data = [] } = useTags();
  return new Map(data.map((t) => [t.name, t.color]));
};

// A rename or delete rewrites tags on threads, so refresh every thread view too.
const refreshAfterTagChange = (qc: ReturnType<typeof useQueryClient>, threadsToo: boolean) => {
  void qc.invalidateQueries({ queryKey: ['tags'] });
  if (threadsToo) {
    void qc.invalidateQueries({ queryKey: ['threads'] });
    void qc.invalidateQueries({ queryKey: ['thread'] });
    void qc.invalidateQueries({ queryKey: ['trackers'] });
  }
};

export const useCreateTag = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; color?: TagColor }) => apiClient.post<Tag>('/tags', body),
    onSuccess: () => refreshAfterTagChange(qc, false),
  });
};

export const useUpdateTag = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; name?: string; color?: TagColor }) => apiClient.patch<Tag>(`/tags/${id}`, body),
    // Optimistic recolor: the swatch changes on click, not after the round trip.
    onMutate: async ({ id, color }) => {
      if (!color) return;
      await qc.cancelQueries({ queryKey: ['tags'] });
      qc.setQueryData<Tag[]>(['tags'], (old) => old?.map((t) => (t.id === id ? { ...t, color } : t)));
    },
    onError: () => refreshAfterTagChange(qc, false),
    onSuccess: (_d, v) => refreshAfterTagChange(qc, v.name !== undefined),
  });
};

export const useDeleteTag = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete<{ ok: true }>(`/tags/${id}`),
    onSuccess: () => refreshAfterTagChange(qc, true),
  });
};

/** Sets a thread's tags by hand. Optimistic: chips change at once, rolled back on failure. */
export const useSetThreadTags = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ threadId, tags }: { threadId: number; tags: string[] }) =>
      apiClient.put<{ labels: string[] }>(`/threads/${threadId}/tags`, { tags }),
    onMutate: async ({ threadId, tags }) => {
      await qc.cancelQueries({ queryKey: ['thread'] });
      const before = qc.getQueriesData<EmailThread>({ queryKey: ['thread'] });
      qc.setQueriesData<EmailThread>({ queryKey: ['thread'] }, (old) =>
        old && old.id === threadId ? { ...old, aiLabels: tags, tagsAt: new Date().toISOString() } : old,
      );
      return { before };
    },
    onError: (_e, _v, ctx) => ctx?.before.forEach(([key, data]) => qc.setQueryData(key, data)),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['threads'] });
      void qc.invalidateQueries({ queryKey: ['tags'] });
    },
  });
};
