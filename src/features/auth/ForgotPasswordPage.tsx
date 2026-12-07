import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircleIcon } from '@phosphor-icons/react';
import { useForgotPassword } from '../../lib/api/auth';
import AuthShell from './AuthShell';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const forgotMutation = useForgotPassword();
  const sent = forgotMutation.isSuccess;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      forgotMutation.mutate(email.trim());
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtext="We'll mail you a link that works for 30 minutes."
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
      {sent ? (
        <div className="text-center">
          <CheckCircleIcon
            weight="regular"
            className="mx-auto h-8 w-8 text-brand-600 dark:text-brand-400"
            aria-hidden="true"
          />
          <p className="mt-4 text-base font-medium text-slate-900 dark:text-slate-50">Check your inbox</p>
          <p className="mx-auto mt-2 max-w-[38ch] text-sm leading-6 text-slate-600 dark:text-slate-400">
            If an account exists for {email}, a reset link is on its way. It expires in 30 minutes.
          </p>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-900 dark:text-slate-100">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="field mt-2"
            />
          </div>

          {forgotMutation.isError && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-400">
              We couldn't send that link. Please try again.
            </p>
          )}

          <button type="submit" disabled={forgotMutation.isPending} className="btn-primary">
            {forgotMutation.isPending ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}