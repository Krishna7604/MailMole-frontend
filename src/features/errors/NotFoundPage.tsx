import { Link } from 'react-router-dom';
import SkipLink from '../../components/a11y/SkipLink';
import MailMoleMark from '../../components/brand/MailMoleMark';

const KNOWN_ROUTES = ['/', '/login', '/register', '/forgot-password', '/app', '/accounts/callback'];

export default function NotFoundPage() {
  // Keep the destination suggestions useful for genuine typos, but never
  // advertise the authenticated app area to an anonymous visitor.
  const suggestions = KNOWN_ROUTES.filter((route) => route === '/' || route === '/login' || route === '/register');

  return (
    <div className="relative flex min-h-dvh items-center bg-slate-50 dark:bg-slate-950">
      <SkipLink targetId="main" />

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-2xl px-6 py-24 focus:outline-none sm:px-8">
        <MailMoleMark size="md" withLabel />

        <p className="mt-16 font-mono text-sm text-slate-500 dark:text-slate-400">404</p>
        <h1 className="mt-2 text-3xl font-medium leading-[1.15] text-slate-900 text-balance dark:text-slate-50 sm:text-4xl">
          Nothing at this address
        </h1>
        <p className="mt-4 max-w-[46ch] text-base leading-7 text-slate-600 dark:text-slate-400">
          The page you asked for doesn't exist or has moved. If you followed a link from an email,
          it may have been a stale one.
        </p>

        <div className="mt-8 flex items-center gap-3">
          <Link to="/" className="btn-primary w-auto px-4">
            Back to home
          </Link>
          <Link to="/login" className="btn-secondary">
            Sign in
          </Link>
        </div>

        <div className="mt-12 border-t border-slate-900/[0.08] pt-6 dark:border-white/10">
          <p className="text-sm text-slate-500 dark:text-slate-400">Were you looking for</p>
          <ul className="mt-3 space-y-1">
            {suggestions.map((route) => (
              <li key={route}>
                <Link
                  to={route}
                  className="text-sm font-medium text-slate-700 underline-offset-4 transition-colors duration-150 hover:text-brand-700 hover:underline dark:text-slate-300 dark:hover:text-brand-300"
                >
                  {route === '/' ? 'Home' : route.slice(1).replace('-', ' ')}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
