import { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useRegister } from '../../lib/api/auth';
import type { RegisterRequest } from '../../types/auth';
import AuthShell from './AuthShell';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
  });
  const navigate = useNavigate();
  const registerMutation = useRegister();
  const errorRef = useRef<HTMLDivElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    registerMutation.mutate(formData as RegisterRequest, {
      onSuccess: () => {
        navigate('/app');
      },
      onError: () => {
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
      title="Create your account"
      subtext="One inbox for every account"
      footer={
        <>
          Already registered?{' '}
          <Link
            to="/login"
            className="font-medium text-brand-700 underline-offset-4 transition-colors duration-150 hover:underline dark:text-brand-300"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-900 dark:text-slate-100">
            Full name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            autoFocus
            required
            placeholder="Ada Lovelace"
            value={formData.name}
            onChange={handleChange}
            className="field mt-2"
          />
        </div>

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
            spellCheck={false}
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleChange}
            className="field mt-2"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-900 dark:text-slate-100">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            value={formData.password}
            onChange={handleChange}
            className="field mt-2"
          />
          <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
            At least 8 characters. You will use this to sign in on every device.
          </p>
        </div>

        <button type="submit" disabled={registerMutation.isPending} aria-busy={registerMutation.isPending} className="btn-primary">
          {registerMutation.isPending && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
          )}
          {registerMutation.isPending ? 'Creating account…' : 'Create account'}
        </button>

        {registerMutation.error && (
          <div
            ref={errorRef}
            tabIndex={-1}
            role="alert"
            className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-600/10 focus:outline-none dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20"
          >
            {registerMutation.error instanceof Error
              ? registerMutation.error.message
              : 'Failed to create account. Please try again.'}
          </div>
        )}
      </form>
    </AuthShell>
  );
}