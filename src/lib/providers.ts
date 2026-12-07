import type { AccountProvider } from '../types/accounts';

// Backend casing is asymmetric by design: the connect URL's :provider path
// segment is lowercase ('gmail'/'outlook'), but the provider value in every
// response body (including the OAuth callback's ?provider= query param) is
// uppercase ('GMAIL'/'OUTLOOK'). This maps the uppercase form to a display label.
export const PROVIDER_LABELS: Record<string, string> = {
  GMAIL: 'Gmail',
  OUTLOOK: 'Outlook',
};

export function formatProvider(provider: string | null | undefined): string {
  if (!provider) return 'Account';
  return PROVIDER_LABELS[provider.toUpperCase()] ?? provider;
}

export function toConnectSlug(provider: AccountProvider): 'gmail' | 'outlook' {
  return provider.toLowerCase() as 'gmail' | 'outlook';
}
