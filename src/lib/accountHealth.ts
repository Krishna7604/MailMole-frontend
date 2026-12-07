import type { EmailAccount } from '../types/accounts';

export type HealthLevel = 'ok' | 'warn' | 'error';

export interface AccountHealth {
  level: HealthLevel;
  /** Short status label for badges. */
  label: string;
  /** One plain sentence on what is wrong and what to do. */
  detail: string | null;
  /** The only fix is signing in again. */
  needsReconnect: boolean;
}

// The server polls every 2 minutes; well past that with no sync means
// something is stuck even though no error was recorded.
export const STALE_SYNC_MS = 15 * 60 * 1000;

export function accountHealth(account: EmailAccount, now = Date.now()): AccountHealth {
  switch (account.status) {
    case 'NEEDS_REAUTH':
      return {
        level: 'error',
        label: 'Access expired',
        detail: 'Google or Microsoft stopped accepting the saved sign-in. Reconnect to resume syncing.',
        needsReconnect: true,
      };
    case 'REVOKED':
      return {
        level: 'error',
        label: 'Access revoked',
        detail: 'Access was removed from the provider side. Reconnect to grant it again.',
        needsReconnect: true,
      };
    case 'ERROR':
      return {
        level: 'error',
        label: 'Sync error',
        detail: account.healthError || 'Syncing stopped after repeated errors. Try reconnecting.',
        needsReconnect: true,
      };
    default:
      break;
  }
  if (account.healthError) {
    return { level: 'warn', label: 'Sync problem', detail: account.healthError, needsReconnect: false };
  }
  if (account.lastSyncAt && now - new Date(account.lastSyncAt).getTime() > STALE_SYNC_MS) {
    return {
      level: 'warn',
      label: 'Sync delayed',
      detail: 'No successful sync in a while. New mail may be late.',
      needsReconnect: false,
    };
  }
  return { level: 'ok', label: 'Connected', detail: null, needsReconnect: false };
}

/** "3 min ago", "2 h ago", "yesterday"… for the last-synced line. */
export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return 'never';
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
