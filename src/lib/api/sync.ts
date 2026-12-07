import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

// Manual sync trigger (powers the Refetch button). First sync runs in
// background server-side — the caller should invalidate ['threads'] on
// success and rely on realtime emits for progress.
export const useTriggerBackfill = () => {
  const queryClient = useQueryClient();

  return useMutation<{ started: boolean }, Error, number>({
    mutationFn: async (accountId) => {
      return apiClient.post<{ started: boolean }>(
        `/sync/accounts/${accountId}/backfill`,
        {},
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['threads'] });
      // Backfill runs server-side for minutes; re-check for new threads.
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['threads'] });
      }, 15000);
    },
  });
};
