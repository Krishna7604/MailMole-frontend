import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

export interface AiCategory {
  id: number;
  name: string;
  keywords: string[];
  labels: string[];
  senders: string[];
  summary: string | null;
  summaryAt: string | null;
  threadCount: number;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface SearchHit {
  threadId: number;
  subject: string;
  from: string;
  snippet: string;
}

export interface ChatResponse {
  reply: string;
  categories: AiCategory[];
  selected?: string;
  results?: SearchHit[];
}

export const useCategories = () => {
  return useQuery<AiCategory[]>({
    queryKey: ['ai-categories'],
    queryFn: async () => {
      const response = await apiClient.get<{ categories: AiCategory[] }>('/ai-mailbox/categories');
      return response.categories;
    },
  });
};

export const useChat = () => {
  const queryClient = useQueryClient();

  return useMutation<ChatResponse, Error, ChatTurn[]>({
    mutationFn: async (messages) => {
      return apiClient.post<ChatResponse>('/ai-mailbox/chat', { messages });
    },
    onSuccess: (data) => {
      queryClient.setQueryData<AiCategory[]>(['ai-categories'], data.categories);
      queryClient.invalidateQueries({ queryKey: ['threads'] });
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, number>({
    mutationFn: async (id) => {
      await apiClient.delete<void>(`/ai-mailbox/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-categories'] });
      queryClient.invalidateQueries({ queryKey: ['threads'] });
    },
  });
};

export const useCategorySummary = () => {
  const queryClient = useQueryClient();

  return useMutation<{ summary: string }, Error, number>({
    mutationFn: async (id) => {
      return apiClient.post<{ summary: string }>(`/ai-mailbox/categories/${id}/summary`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-categories'] });
    },
  });
};

// "Ask your mail": a one-line answer, the first few matching mails, and the
// filter that produced them (what "Show more" opens and "Track" saves).
export interface AskSource {
  threadId: number;
  subject: string;
  from: string;
  date: string | null;
}

export interface AskFilter {
  q?: string;
  from?: string;
  after?: string;
  before?: string;
}

export interface AskResponse {
  answer: string;
  sources: AskSource[];
  mode: 'ai' | 'search';
  filter: AskFilter | null;
  total: number;
}

export const useAsk = () =>
  useMutation<AskResponse, Error, string>({
    mutationFn: async (question) => {
      const r = await apiClient.post<Omit<AskResponse, 'sources'> & { sources: (Omit<AskSource, 'threadId'> & { threadId: string | number })[] }>('/ai-mailbox/ask', { question });
      return { ...r, sources: r.sources.map((s) => ({ ...s, threadId: Number(s.threadId) })) };
    },
  });
