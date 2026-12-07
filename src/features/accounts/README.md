# Accounts Feature

Connect/disconnect email accounts and view their sync health (S6).

## Components

- `AccountsPage.tsx` - Connected-accounts list, OAuth connect buttons
  (Gmail/Outlook), status badges, and a Reconnect CTA for `NEEDS_REAUTH`
  accounts.
- `AccountsCallbackPage.tsx` - Route target for the backend's OAuth 302
  redirect (`/accounts/callback?connected=&provider=&accountId=|error=`).
  Reads the query params, invalidates the accounts query on success, and
  forwards a success/error banner to `AccountsPage` via router state.

Uses `lib/api/accounts.ts` for all requests and `lib/providers.ts` for
provider labels/casing — see `docs/api.md` for the OAuth contract and
`docs/design/design-system.md` for the visual patterns in use.
