import { createBrowserRouter, Navigate } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import RootLayout from '../components/layout/RootLayout';
import LandingPage from '../features/landing/LandingPage';
import LoginPage from '../features/auth/LoginPage';
import RegisterPage from '../features/auth/RegisterPage';
import ForgotPasswordPage from '../features/auth/ForgotPasswordPage';
import ResetPasswordPage from '../features/auth/ResetPasswordPage';
import DashboardPage from '../features/dashboard/DashboardPage';
import AccountsPage from '../features/accounts/AccountsPage';
import AccountsCallbackPage from '../features/accounts/AccountsCallbackPage';
import MailboxPage from '../features/mailbox/MailboxPage';
import AiMailboxPage from '../features/ai-mailbox/AiMailboxPage';
import AskPage from '../features/ai-mailbox/AskPage';
import SettingsPage from '../features/settings/SettingsPage';
import NotFoundPage from '../features/errors/NotFoundPage';

const routes: RouteObject[] = [
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  },
  {
    // Backend redirects here (302) after the OAuth connect round-trip —
    // must be a top-level path matching FRONTEND_URL + this exact route.
    path: '/accounts/callback',
    element: (
      <ProtectedRoute>
        <AccountsCallbackPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/app',
    element: (
      <ProtectedRoute>
        <RootLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <DashboardPage />,
      },
      {
        path: 'mailbox',
        element: <MailboxPage />,
      },
      {
        path: 'ai-mailbox',
        element: <AiMailboxPage />,
      },
      {
        path: 'ai-mailbox/ask',
        element: <AskPage />,
      },
      {
        path: 'accounts',
        element: <AccountsPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
    ],
  },
  {
    // Wildcard last: an unmatched path is a real dead end otherwise, and
    // React Router's default error screen is unstyled and off-brand.
    path: '*',
    element: <NotFoundPage />,
  },
];

export const router = createBrowserRouter(routes);