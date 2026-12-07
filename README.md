# MailMole Frontend

MailMole is a unified email inbox that brings all your email accounts into one chat-like interface.

## Project Overview

This is the frontend repository for MailMole, built with React, TypeScript, and webpack. The application provides a chat-like interface for managing emails from multiple accounts in a single view.

## Features

- **Unified Inbox**: View emails from all connected accounts in one place
- **Chat-like Interface**: Emails displayed as conversation threads
- **Multi-Account Support**: Connect Gmail, Outlook, and other email providers
- **Real-time Updates**: Live updates for new emails and notifications
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Project Docs

Full project details live in [`docs/`](./docs/README.md) (current state,
architecture) and [`plans/`](./plans/README.md) (active/completed plans). Keep
both updated — see `.claude/skills/project-docs/SKILL.md`. Package manager
is **Yarn** (`yarn dev`, `yarn build`, ...).

## Tech Stack

- **Framework**: React 18 with TypeScript
- **Build Tool**: webpack (dev server + prod bundle)
- **Routing**: React Router v6
- **State Management**: Zustand for local state, TanStack Query for server state
- **Styling**: Tailwind CSS v4
- **UI Components**: Phosphor icons (`weight="light"` throughout)
- **Data Visualization**: TanStack Virtual for virtualized lists
- **Real-time**: Socket.IO for real-time updates
- **Form Handling**: React Hook Form with Zod validation
- **Date Utilities**: date-fns

## Getting Started

1. Install dependencies:
   ```bash
   yarn install
   ```

2. Start the development server:
   ```bash
   yarn dev
   ```

3. Build for production:
   ```bash
   yarn build
   ```

## Project Structure

```
src/
├─ app/            # Router setup and root application files
├─ features/       # Feature-specific components and pages
├─ components/     # Shared UI components
├─ lib/           # Utility libraries and API clients
├─ store/          # Zustand stores for state management
├─ types/          # TypeScript type definitions
└─ styles/         # Global styles and Tailwind configuration
```

## Design System

`docs/design/design-system.md` is the source of truth: tokens, the
`.card` / `.lift` / `.spotlight` / `.chip` vocabulary, motion rules, and the
checklist for new screens. Two skills in `.agents/skills/`
(`redesign-existing-projects`, `high-end-visual-design`) back it — read both
before a UI change.

## Development Guidelines

- Follow the project documentation workflow: read `docs/` and `plans/` before starting
- Update documentation after making changes
- Use TypeScript for all new code
- Follow the established project structure
- Write clean, maintainable code with clear comments

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Update documentation as needed
5. Submit a pull request

## License

This project is licensed under the MIT License.