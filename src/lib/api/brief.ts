import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export interface BriefItem {
  threadId: number;
  accountId: number;
  subject: string;
  from: string;
  line: string;
  unreadCount: number;
  aiLabels: string[];
}

export interface BriefDto {
  date: string;
  headline: string;
  items: BriefItem[];
  stats: { unreadTotal: number; threadCount: number; needsReply: number };
  model: string | null;
  generatedAt: string;
  fresh: boolean;
}

// Morning brief (generated on demand when the cron hasn't yet).
export const useBrief = (enabled = true) => {
  return useQuery<BriefDto>({
    queryKey: ['brief'],
    queryFn: async () => apiClient.get<BriefDto>('/brief'),
    enabled,
    // A brief is a daily artifact — don't refetch on every focus.
    staleTime: 5 * 60 * 1000,
  });
};
