# Settings Feature

This feature provides the settings page for the MailMole application.

## Components

- `SettingsPage.tsx` - Read-only profile section (name/email from
  `useAuthStore`) + a placeholder for preferences/retention/automations.
  Not wired to `GET/PATCH /preferences` yet — that's separate backend
  integration work, not just a visual redesign.