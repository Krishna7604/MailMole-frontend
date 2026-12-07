import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { create } from 'zustand';
import type { AuthResponse } from '../../types/auth';
import { useAuthStore } from '../../store/useAuthStore';
import { apiClient } from '../api/client';

// Connection status for the stale/offline badge. socket.io reconnects on
// its own (exponential backoff); this store just mirrors what it tells us
// so the UI can say "Live" vs "Reconnecting…" instead of going silent.
type RealtimeStatus = 'connecting' | 'connected' | 'disconnected';

interface RealtimeState {
  status: RealtimeStatus;
  setStatus: (s: RealtimeStatus) => void;
}

export const useRealtimeStatus = create<RealtimeState>()((set) => ({
  status: 'disconnected',
  setStatus: (status) => set({ status }),
}));

let socket: Socket | null = null;
// True while we hold a live refresh attempt — mirrors the single-flight
// rule in client.ts (refresh tokens are single-use; two concurrent
// refreshes with the same token 401 and log the user out).
let refreshing = false;

async function refreshSession(): Promise<string | null> {
  if (refreshing) return null;
  refreshing = true;
  try {
    const refreshToken = useAuthStore.getState().refreshToken;
    if (!refreshToken) return null;
    const data = await apiClient.post<AuthResponse>('/auth/refresh', { refreshToken });
    useAuthStore.getState().refreshTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  } finally {
    refreshing = false;
  }
}

/** Invalidate callbacks are wired by useRealtime (it owns the QueryClient). */
export interface RealtimeHandlers {
  onThreadUpsert: () => void;
  onMessageUpsert: (threadId: string) => void;
  onAccountHealth: () => void;
  onTrackerUpdated: () => void;
}

export function connectRealtime(token: string, handlers: RealtimeHandlers): Socket {
  disconnectRealtime();
  useRealtimeStatus.getState().setStatus('connecting');

  // Same origin everywhere: dev :5173 proxies /socket.io → :3123, prod is
  // same-origin behind nginx. No URL needed — io() defaults to location.
  const s = io({ auth: { token }, reconnection: true });

  // Per the backend contract (docs/api.md): an `auth:expired` event means
  // the access token lapsed — silent refresh + reconnect, no logout. A
  // disconnect WITHOUT it is network/server trouble — normal reconnect
  // with backoff, token untouched. Only a failed refresh logs out.
  s.on('auth:expired', () => {
    void refreshSession().then((newToken) => {
      if (newToken) {
        s.auth = { token: newToken };
        s.connect();
      } else {
        useAuthStore.getState().logout();
        s.disconnect();
      }
    });
  });

  s.on('connect', () => useRealtimeStatus.getState().setStatus('connected'));
  s.on('disconnect', () => useRealtimeStatus.getState().setStatus('disconnected'));

  s.on('thread:upsert', () => handlers.onThreadUpsert());
  s.on('message:upsert', (payload: { threadId?: string }) => {
    handlers.onThreadUpsert();
    if (payload?.threadId) handlers.onMessageUpsert(payload.threadId);
  });
  s.on('account:health', () => handlers.onAccountHealth());
  s.on('tracker:updated', () => handlers.onTrackerUpdated());

  socket = s;
  return s;
}

export function disconnectRealtime(): void {
  socket?.disconnect();
  socket = null;
  useRealtimeStatus.getState().setStatus('disconnected');
}
