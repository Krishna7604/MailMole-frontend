import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import SkipLink from '../../components/a11y/SkipLink';
import Bezel from '../../components/ui/Bezel';
import MailMoleMark from '../../components/brand/MailMoleMark';

interface AuthShellProps {
  title: string;
  subtext: string;
  children: ReactNode;
  /** Rendered under the card — usually a "already registered? sign in" line. */
  footer?: ReactNode;
  /** Lowered to true for the reset-token screen, which is a bare card. */
  narrow?: boolean;
}

/**
 * Shared chrome for the auth screens. Left column states what the product is;
 * the form column is the only interactive part. Below 1024px the left column
 * collapses to just the mark.
 */
export default function AuthShell({ title, subtext, children, footer, narrow = false }: AuthShellProps) {
  return (
    <div className="relative min-h-full bg-slate-50 dark:bg-slate-950">
      <SkipLink targetId="main" />

      <div
        className={`mx-auto grid min-h-dvh w-full max-w-7xl grid-cols-1 items-center gap-12 px-6 py-12 sm:px-8 lg:grid-cols-2 lg:gap-24 lg:px-12 ${
          narrow ? 'lg:max-w-5xl' : ''
        }`}
      >
        <aside className="lg:pe-8">
          <MailMoleMark size="md" withLabel />

          <h2 className="mt-12 hidden max-w-[20ch] text-4xl font-medium leading-[1.1] text-slate-900 text-balance dark:text-slate-50 lg:block">
            Gmail, Outlook and IMAP in one inbox
          </h2>
          <p className="mt-4 hidden max-w-[46ch] text-base leading-7 text-slate-600 lg:block dark:text-slate-400">
            Sync keeps running in the background, so your threads are current when you
            open them.
          </p>

          <p className="mt-10 hidden text-sm text-slate-500 lg:block dark:text-slate-400">
            <Link
              to="/"
              className="underline-offset-4 transition-colors duration-150 hover:text-slate-900 hover:underline dark:hover:text-slate-50"
            >
              Back to home
            </Link>
          </p>
        </aside>

        <main id="main" tabIndex={-1} className="w-full focus:outline-none">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8">
              <h1 className="text-2xl font-medium text-slate-900 text-balance dark:text-slate-50">{title}</h1>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{subtext}</p>
            </div>

            <Bezel>
              <div className="p-6 lg:p-8">{children}</div>
            </Bezel>

            {footer && <div className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">{footer}</div>}
          </div>
        </main>
      </div>
    </div>
  );
}
