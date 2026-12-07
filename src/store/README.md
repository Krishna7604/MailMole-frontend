# Store

Zustand stores for managing application state.

## Stores

- `useAuthStore.ts` - Authentication state management (tokens, user info)

Email accounts are server state (TanStack Query, `lib/api/accounts.ts`) —
no separate Zustand store for them; there's no "primary account" or other
client-only concept to track beyond what the API returns.