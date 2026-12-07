import { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { useLogin } from '../../lib/api/auth';
import type { LoginRequest } from '../../types/auth';
import AuthShell from './AuthShell';

export default function LoginPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const loginMutation = useLogin();
  const errorRef = useRef<HTMLDivElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate(formData as LoginRequest, {
      onSuccess: () => {
        navigate('/app');
      },
      onError: () => {
        // Move focus to the error so screen readers announce it.
        requestAnimationFrame(() => errorRef.current?.focus());
      },
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <AuthShell
      title="Sign in"
      subtext="Sign in to pick up your threads where you left them."
      footer={
        <>
          No account yet?{' '}
          <Link
            to="/register"
            className="font-medium text-brand-700 underline-offset-4 transition-colors duration-150 hover:underline dark:text-brand-300"
          >
            Create one
          </Link>
        </>
      }
    >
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
            autoFocus
            required
            spellCheck={false}
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleChange}
            className="field mt-2"
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="password" className="block text-sm font-medium text-slate-900 dark:text-slate-100">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-slate-500 underline-offset-4 transition-colors duration-150 hover:text-brand-700 hover:underline dark:text-slate-400 dark:hover:text-brand-300"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-2">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={formData.password}
              onChange={handleChange}
              className="field pe-14"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-1 end-1 flex w-11 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors duration-150 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:text-slate-200"
            >
              {showPassword ? (
                <EyeSlashIcon weight="regular" className="h-5 w-5" aria-hidden="true" />
              ) : (
                <EyeIcon weight="regular" className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loginMutation.isPending} aria-busy={loginMutation.isPending} className="btn-primary">
          {loginMutation.isPending && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
          )}
          {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
        </button>

        {loginMutation.error && (
          <div
            ref={errorRef}
            tabIndex={-1}
            role="alert"
            className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-600/10 focus:outline-none dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20"
          >
            {loginMutation.error instanceof Error
              ? loginMutation.error.message
              : 'Invalid email or password.'}
          </div>
        )}
      </form>
    </AuthShell>
  );
}
