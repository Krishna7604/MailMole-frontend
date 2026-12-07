import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

export interface PreferencesData {
  viewConfig: unknown;
  viewConfigVersion: number;
  timezone: string;
  retention: string;
  briefTime: string | null;
}

export const usePreferences = () => {
  return useQuery<PreferencesData>({
    queryKey: ['preferences'],
    queryFn: async () => apiClient.get<PreferencesData>('/preferences'),
    staleTime: 60 * 1000,
  });
};

/** Merges a partial ViewConfig over the stored one (PATCH replaces wholesale server-side). */
export const useUpdateViewConfig = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (viewConfig: Record<string, unknown>) =>
      apiClient.patch<PreferencesData>('/preferences', { viewConfig }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
    },
  });
};
