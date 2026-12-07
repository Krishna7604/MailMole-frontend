# Dashboard Feature

This feature provides the main dashboard view for the MailMole application.

## Components

- `DashboardPage.tsx` - Greeting + connected-accounts count (real, via
  `lib/api/accounts.ts`) + an unread-threads placeholder (Threads endpoint
  doesn't exist on the backend yet) + a contextual CTA (connect an
  account, or go to mailbox).