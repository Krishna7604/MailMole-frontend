import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircleIcon } from '@phosphor-icons/react';
import { useResetPassword } from '../../lib/api/auth';
import AuthShell from './AuthShell';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const navigate = useNavigate();
  const resetMutation = useResetPassword();
  const done = resetMutation.isSuccess;
  const mismatch = confirm.length > 0 && newPassword !== confirm;
  const tooShort = newPassword.length > 0 && newPassword.length < 8;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || mismatch || tooShort) return;
    resetMutation.mutate(
      { token, newPassword },
      { onSuccess: () => setTimeout(() => navigate('/login'), 2500) },
    );
  };

  if (!token) {
    return (
      <AuthShell
        title="This link is incomplete"
        subtext="Reset links carry a token. Open the link from your email again, or request a fresh one."
        narrow
        footer={
          <Link
            to="/login"
            className="font-medium text-brand-700 underline-offset-4 transition-colors duration-150 hover:underline dark:text-brand-300"
          >
            Back to sign in
          </Link>
        }
      >
        <Link to="/forgot-password" className="btn-primary no-underline">
          Request a new link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtext="At least 8 characters. You'll be signed out everywhere else."
      narrow
      footer={
        <Link
          to="/login"
          className="font-medium text-brand-700 underline-offset-4 transition-colors duration-150 hover:underline dark:text-brand-300"
        >
          Back to sign in
        </Link>
      }
    >
      {done ? (
        <div className="text-center">
          <CheckCircleIcon
            weight="regular"
            className="mx-auto h-8 w-8 text-brand-600 dark:text-brand-400"
            aria-hidden="true"
          />
          <p className="mt-4 text-base font-medium text-slate-900 dark:text-slate-50">Password updated</p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Taking you to sign in…</p>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-slate-900 dark:text-slate-100">
              New password
            </label>
            <input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              required
              autoFocus
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              aria-invalid={tooShort}
              aria-describedby={tooShort ? 'newPassword-hint' : undefined}
              className="field mt-2"
            />
            {tooShort && (
              <p id="newPassword-hint" className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                At least 8 characters.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="confirm" className="block text-sm font-medium text-slate-900 dark:text-slate-100">
              Confirm new password
            </label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={mismatch}
              aria-describedby={mismatch ? 'confirm-hint' : undefined}
              className="field mt-2"
            />
            {mismatch && (
              <p id="confirm-hint" className="mt-2 text-xs text-red-700 dark:text-red-400">
                Passwords don't match.
              </p>
            )}
          </div>

          {resetMutation.isError && (
            <p role="alert" className="text-sm leading-6 text-red-700 dark:text-red-400">
              This link is invalid or expired.{' '}
              <Link to="/forgot-password" className="font-medium underline underline-offset-4">
                Request a fresh one
              </Link>
              .
            </p>
          )}

          <button
            type="submit"
            disabled={resetMutation.isPending || mismatch || tooShort || newPassword.length === 0}
            className="btn-primary"
          >
            {resetMutation.isPending ? 'Updating…' : 'Update password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}