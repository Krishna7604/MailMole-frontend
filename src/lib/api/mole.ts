import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { ViewConfig } from '../viewConfig';

export interface MoleTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface MoleAction {
  type: 'restrict_contact' | 'unrestrict_contact';
  email: string;
}

export interface MoleChatResponse {
  reply: string;
  patch: { op: string; path: string; value?: unknown }[] | null;
  preview: string[];
  action: MoleAction | null;
  valid: boolean;
}

export interface MoleHistoryRow {
  id: number;
  source: string;
  patch: unknown;
  preview: string[];
  createdAt: string;
}

export const useMoleChat = () => {
  return useMutation<MoleChatResponse, Error, MoleTurn[]>({
    mutationFn: async (messages) => {
      return apiClient.post<MoleChatResponse>('/mole/chat', { messages });
    },
  });
};

export const useApplyPatch = () => {
  const queryClient = useQueryClient();

  return useMutation<{ viewConfig: ViewConfig; version: number }, Error, unknown[]>({
    mutationFn: async (patch) => {
      return apiClient.post<{ viewConfig: ViewConfig; version: number }>('/mole/apply', { patch });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
      queryClient.invalidateQueries({ queryKey: ['mole-history'] });
    },
  });
};

export const useMoleUndo = () => {
  const queryClient = useQueryClient();

  return useMutation<{ viewConfig: ViewConfig; version: number }, Error, void>({
    mutationFn: async () => {
      return apiClient.post<{ viewConfig: ViewConfig; version: number }>('/mole/undo', {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
      queryClient.invalidateQueries({ queryKey: ['mole-history'] });
    },
  });
};

export const useMoleHistory = (enabled = true) => {
  return useQuery<MoleHistoryRow[]>({
    queryKey: ['mole-history'],
    queryFn: async () => {
      const response = await apiClient.get<{ history: MoleHistoryRow[] }>('/mole/history');
      return response.history;
    },
    enabled,
  });
};

export interface RestrictedContactResult {
  id: number;
  email: string;
  name: string | null;
  isRestricted: boolean;
}

export const useRestrictContact = () => {
  const queryClient = useQueryClient();

  return useMutation<
    { contact: RestrictedContactResult },
    Error,
    { email: string; restricted: boolean }
  >({
    mutationFn: async ({ email, restricted }) => {
      return apiClient.post<{ contact: RestrictedContactResult }>('/mole/actions/restrict', {
        email,
        restricted,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['threads'] });
      queryClient.invalidateQueries({ queryKey: ['thread'] });
    },
  });
};
