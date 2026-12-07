export type AccountProvider = 'GMAIL' | 'OUTLOOK';

export type AccountStatus = 'CONNECTED' | 'NEEDS_REAUTH' | 'REVOKED' | 'ERROR';

export interface EmailAccount {
  id: number;
  provider: AccountProvider;
  emailAddress: string;
  status: AccountStatus;
  lastSyncAt: string | null;
  healthError?: string;
}

export interface ConnectAccountResponse {
  url: string;
}
