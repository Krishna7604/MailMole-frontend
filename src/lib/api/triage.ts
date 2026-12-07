import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export type TriageSection = 'needsReply' | 'bills' | 'waiting' | 'noise';

export interface TriageItem {
  threadId: number;
  accountId: number;
  subject: string;
  fromName: string | null;
  fromEmail: string;
  snippet: string | null;
  lastActivityAt: string;
  unread: boolean;
  reason: string;
  amount?: string;
  due?: string;
  replyBy?: string;
  unsubscribeUrl?: string;
  externalUrl: string | null;
}

export interface Triage {
  sections: Record<TriageSection, { total: number; items: TriageItem[] }>;
  noiseIds: number[];
  generatedAt: string;
}

interface Raw {
  sections: Record<TriageSection, { total: number; items: (Omit<TriageItem, 'threadId' | 'accountId'> & { threadId: string | number; accountId: string | number })[] }>;
  noiseIds: (string | number)[];
  generatedAt: string;
}

/** "What needs me today?", sorted server-side. Refreshes every minute and on focus. */
export const useTriage = () =>
  useQuery<Triage>({
    queryKey: ['triage'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const raw = await apiClient.get<Raw>('/ai-mailbox/triage');
      const sections = Object.fromEntries(
        (Object.keys(raw.sections) as TriageSection[]).map((k) => [
          k,
          {
            total: raw.sections[k].total,
            items: raw.sections[k].items.map((i) => ({ ...i, threadId: Number(i.threadId), accountId: Number(i.accountId) })),
          },
        ]),
      ) as Triage['sections'];
      return { sections, noiseIds: raw.noiseIds.map(Number), generatedAt: raw.generatedAt };
    },
  });
