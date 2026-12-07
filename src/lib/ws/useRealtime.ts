import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import { connectRealtime, disconnectRealtime } from './socket';

/**
 * Opens the single shared socket.io connection for the signed-in user and
 * bridges server events into the TanStack Query cache:
 * - thread:upsert / message:upsert → refresh the list + the open thread
 * - account:health → refresh the accounts list (drives the NEEDS_REAUTH banner)
 *
 * Mount once (RootLayout) — never per-page, or every navigation reconnects.
 */
export function useRealtime(): void {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((s) => s.accessToken);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      disconnectRealtime();
      return;
    }
    const s = connectRealtime(accessToken, {
      onThreadUpsert: () => {
        void queryClient.invalidateQueries({ queryKey: ['threads'] });
      },
      onMessageUpsert: (threadId) => {
        void queryClient.invalidateQueries({ queryKey: ['thread', threadId] });
      },
      onAccountHealth: () => {
        void queryClient.invalidateQueries({ queryKey: ['accounts'] });
      },
      onTrackerUpdated: () => {
        void queryClient.invalidateQueries({ queryKey: ['trackers'] });
        void queryClient.invalidateQueries({ queryKey: ['tracker'] });
      },
    });
    return () => {
      s.disconnect();
      disconnectRealtime();
    };
  }, [isAuthenticated, accessToken, queryClient]);
}
