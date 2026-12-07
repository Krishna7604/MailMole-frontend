# Auth Feature

Registration and sign-in.

## Components

- `LoginPage.tsx` - Email/password sign-in; on success navigates to `/app`.
- `RegisterPage.tsx` - Account creation (auto-login on success, per the
  backend contract); on success navigates to `/app`.

Both use `lib/api/auth.ts` (`useLogin`/`useRegister`, backed by TanStack
Query) and share the calm centered-card layout described in
`docs/design/design-system.md`.
