import { Link, useLocation } from 'react-router-dom';
import { WarningIcon } from '@phosphor-icons/react';
import { useAccounts, useConnectAccount } from '../../lib/api/accounts';
import { useTriggerBackfill } from '../../lib/api/sync';
import { accountHealth } from '../../lib/accountHealth';
import { toConnectSlug } from '../../lib/providers';

/**
 * One calm line at the top of the app when an account can't sync: says which
 * account, why, and gives the one-click fix (reconnect, or sync now).
 * Hidden when everything is healthy and on the Accounts page, which already
 * shows the same detail per account.
 */
export default function SyncHealthBanner() {
  const { pathname } = useLocation();
  const { data: accounts = [] } = useAccounts();
  const { mutate: connect, isPending: connecting, isError: connectFailed } = useConnectAccount();
  const { mutate: syncNow, isPending: syncing } = useTriggerBackfill();

  const problems = accounts
    .map((a) => ({ account: a, health: accountHealth(a) }))
    .filter((p) => p.health.level !== 'ok');
  if (problems.length === 0 || pathname.startsWith('/app/accounts')) return null;

  // Errors outrank warnings; show the worst first and count the rest.
  problems.sort((a, b) => Number(b.health.level === 'error') - Number(a.health.level === 'error'));
  const { account, health } = problems[0];
  const more = problems.length - 1;
  const isError = health.level === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2 text-sm sm:px-6 ${
        isError
          ? 'border-red-600/15 bg-red-50 text-red-900 dark:border-red-400/20 dark:bg-red-500/10 dark:text-red-200'
          : 'border-amber-600/15 bg-amber-50 text-amber-900 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-200'
      }`}
    >
      <WarningIcon weight="regular" className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{account.emailAddress}</span>: {health.label.toLowerCase()}.{' '}
        {health.detail}
        {more > 0 && ` ${more} more account${more > 1 ? 's' : ''} need attention.`}
        {connectFailed && ' Couldn’t start the reconnect; try again.'}
      </p>
      <div className="flex items-center gap-3">
        {health.needsReconnect ? (
          <button
            type="button"
            disabled={connecting}
            onClick={() => connect(toConnectSlug(account.provider))}
            className="font-medium underline underline-offset-4 hover:no-underline disabled:opacity-60"
          >
            {connecting ? 'Redirecting…' : 'Reconnect'}
          </button>
        ) : (
          account.provider === 'GMAIL' && (
            <button
              type="button"
              disabled={syncing}
              onClick={() => syncNow(account.id)}
              className="font-medium underline underline-offset-4 hover:no-underline disabled:opacity-60"
            >
              {syncing ? 'Syncing…' : 'Sync now'}
            </button>
          )
        )}
        <Link to="/app/accounts" className="underline underline-offset-4 hover:no-underline">
          Details
        </Link>
      </div>
    </div>
  );
}
