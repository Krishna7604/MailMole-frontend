import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAccounts, useConnectAccount, useDisconnectAccount } from '../../lib/api/accounts';
import { useTriggerBackfill } from '../../lib/api/sync';
import { PROVIDER_LABELS, toConnectSlug } from '../../lib/providers';
import { accountHealth, timeAgo } from '../../lib/accountHealth';
import type { HealthLevel } from '../../lib/accountHealth';
import Reveal from '../../components/motion/Reveal';

interface CallbackState {
 connectedProvider?: string;
 connectError?: string;
}

const LEVEL_STYLES: Record<HealthLevel, { text: string; dot: string }> = {
 ok: { text: 'text-slate-600 dark:text-slate-300', dot: 'bg-green-600 dark:bg-green-400' },
 warn: { text: 'text-amber-700 dark:text-amber-300', dot: 'bg-amber-500' },
 error: { text: 'text-red-700 dark:text-red-300', dot: 'bg-red-600 dark:bg-red-400' },
};

export default function AccountsPage() {
  const location = useLocation();
  const callbackState = location.state as CallbackState | null;
  const [banner, setBanner] = useState(callbackState);

  const { data: accounts = [], isLoading, isError, error, refetch } = useAccounts();
  const { mutate: connectAccount, isPending: isConnecting, error: connectError, reset: resetConnect } = useConnectAccount();
  const { mutate: syncNow, isPending: isSyncing, variables: syncingId, isError: isSyncError } = useTriggerBackfill();
  const { mutate: disconnectAccount, isPending: isDisconnecting, isError: isDisconnectError } = useDisconnectAccount();
  // Per-provider pending: the redirect leaves the page on success, so the
  // pending label only ever clears on failure — exactly when it matters.
  const [connectingProvider, setConnectingProvider] = useState<'gmail' | 'outlook' | null>(null);
  // Two-tap disconnect: first tap arms, second confirms. No window.confirm
  // (blocks the tab, no undo context, jarring).
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  const handleConnect = (provider: 'gmail' | 'outlook') => {
    resetConnect();
    setConnectingProvider(provider);
    // Kept on failure too — it powers the inline "Try again" retry below.
    connectAccount(provider);
  };

  const handleDisconnect = (accountId: number) => {
    if (confirmingId !== accountId) {
      setConfirmingId(accountId);
      return;
    }
    setConfirmingId(null);
    disconnectAccount(accountId);
  };

 return (
  <div className="py-8">
   <div className="mx-auto max-w-4xl px-4 sm:px-6 md:px-8">
    <Reveal>
     <h1 className="text-3xl font-medium leading-[1.15] text-slate-900 text-balance dark:text-slate-50">Email accounts</h1>
     <p className="mt-2 max-w-[52ch] text-base leading-7 text-slate-600 dark:text-slate-400">
      Connect the accounts you want to see in your inbox.
     </p>
    </Reveal>

    {banner?.connectedProvider && (
     <div className="mt-6 flex items-center justify-between rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 ring-1 ring-inset ring-green-600/10 dark:bg-green-500/10 dark:text-green-300 dark:ring-green-500/20">
      <span>{banner.connectedProvider} account connected</span>
      <button className="link-action" onClick={() => setBanner(null)}>Dismiss</button>
     </div>
    )}
    {banner?.connectError && (
     <div className="mt-6 flex items-center justify-between rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-inset ring-red-600/10 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20">
      <span>{banner.connectError}</span>
      <button className="link-action" onClick={() => setBanner(null)}>Dismiss</button>
     </div>
    )}

    <Reveal delay={60}><div className="card mt-8 p-6">
     <h2 className="text-base font-medium text-slate-900 dark:text-slate-100 ">Connect an account</h2>
     <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 ">
      You'll be redirected to sign in and grant access.
     </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => handleConnect('gmail')}
          disabled={isConnecting}
          aria-busy={isConnecting && connectingProvider === 'gmail'}
          className="btn-secondary gap-2.5 !py-1.5 !pl-2 !pr-5 disabled:opacity-50"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 dark:bg-red-500/10">
            <span className="text-sm font-medium text-red-600 dark:text-red-400">M</span>
          </span>
          {isConnecting && connectingProvider === 'gmail' ? 'Redirecting…' : 'Connect Gmail'}
        </button>
        <button
          type="button"
          onClick={() => handleConnect('outlook')}
          disabled={isConnecting}
          aria-busy={isConnecting && connectingProvider === 'outlook'}
          className="btn-secondary gap-2.5 !py-1.5 !pl-2 !pr-5 disabled:opacity-50"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 dark:bg-sky-500/10">
            <span className="text-sm font-medium text-sky-700 dark:text-sky-300">O</span>
          </span>
          {isConnecting && connectingProvider === 'outlook' ? 'Redirecting…' : 'Connect Outlook'}
        </button>
      </div>
      {connectError && (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {connectError instanceof Error ? connectError.message : 'Couldn’t start the connection.'}{' '}
          {connectingProvider && (
            <button
              type="button"
              onClick={() => handleConnect(connectingProvider)}
              className="link-action text-brand-700 dark:text-brand-300"
            >
              Try again
            </button>
          )}
        </p>
      )}
    </div></Reveal>

    <Reveal delay={120}><div className="card mt-4 overflow-hidden">
     <div className="px-6 py-4">
      <h2 className="text-base font-medium text-slate-900 dark:text-slate-100 ">Connected accounts</h2>
     </div>
      <div className="border-t border-slate-900/[0.08] dark:border-white/10">
        {isLoading ? (
          <div className="space-y-3 px-6 py-6" aria-busy="true" aria-label="Loading accounts…">
            {[0, 1].map((i) => (
              <div key={i} className="animate-skeleton flex items-center gap-3" aria-hidden="true">
                <div className="h-9 w-9 rounded-lg bg-slate-200 dark:bg-slate-700" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 rounded-full bg-slate-200 dark:bg-slate-700" />
                  <div className="h-3 w-1/4 rounded-full bg-slate-200 dark:bg-slate-700" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="px-7 py-12 text-center" role="alert">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Couldn’t load your accounts</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {error instanceof Error ? error.message : 'Check your connection and try again.'}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="btn-primary mx-auto mt-6 !w-auto !py-2 !text-sm"
            >
              Try again
            </button>
          </div>
        ) : accounts.length === 0 ? (
       <div className="px-7 py-12 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400 ">No accounts connected yet</p>
       </div>
      ) : (
       <ul className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.07] ">
        {accounts.map((account) => {
         const health = accountHealth(account);
         const style = LEVEL_STYLES[health.level];
         return (
         <li key={account.id} className="row-hover flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-3 hover:bg-slate-50 dark:hover:bg-slate-800">
          <div className="flex min-w-0 items-center gap-3.5">
           <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
             {account.emailAddress.charAt(0).toUpperCase()}
            </span>
           </div>
           <div className="min-w-0">
            <h3 className="truncate text-sm font-medium text-slate-900 dark:text-slate-100 ">{account.emailAddress}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 ">
             {PROVIDER_LABELS[account.provider]}
             {account.provider === 'GMAIL'
              ? ` · last synced ${timeAgo(account.lastSyncAt)}`
              : ' · mail sync for Outlook isn’t available yet'}
            </p>
            {health.detail && (
             <p className={`mt-0.5 max-w-prose text-xs ${style.text}`}>{health.detail}</p>
            )}
           </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
           <span className={`inline-flex items-center gap-1.5 text-xs ${style.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
            {health.label}
           </span>
            {health.needsReconnect ? (
              <button
                onClick={() => handleConnect(toConnectSlug(account.provider))}
                disabled={isConnecting}
                className="link-action text-sm font-medium text-brand-700 dark:text-brand-300 hover:text-brand-800"
              >
                Reconnect
              </button>
            ) : (
              account.provider === 'GMAIL' && (
                <button
                  onClick={() => syncNow(account.id)}
                  disabled={isSyncing}
                  className="link-action text-sm text-brand-700 dark:text-brand-300 hover:text-brand-800 disabled:opacity-50"
                >
                  {isSyncing && syncingId === account.id ? 'Syncing…' : 'Sync now'}
                </button>
              )
            )}
            {confirmingId === account.id ? (
              <span className="flex items-center gap-2">
                <button
                  onClick={() => handleDisconnect(account.id)}
                  disabled={isDisconnecting}
                  aria-label={`Confirm disconnect ${account.emailAddress}`}
                  className="chip !py-1.5 bg-red-600 !text-sm font-medium !text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Confirm?
                </button>
                <button
                  onClick={() => setConfirmingId(null)}
                  className="link-action text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Keep
                </button>
              </span>
            ) : (
              <button
                onClick={() => handleDisconnect(account.id)}
                disabled={isDisconnecting}
                className="link-action text-sm text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
              >
                Disconnect
              </button>
            )}
          </div>
        </li>
         );
        })}
    </ul>
  )}
  {isSyncError && (
    <p className="border-t border-slate-900/[0.08] px-6 py-3 text-sm text-red-600 dark:border-slate-800" role="alert">
      Couldn’t start a sync. Check the account status above, or reconnect it.
    </p>
  )}
  {isDisconnectError && (
    <p className="border-t border-slate-900/[0.08] px-6 py-3 text-sm text-red-600 dark:border-slate-800" role="alert">
      Couldn’t disconnect that account. Try again.
    </p>
  )}
     </div>
    </div></Reveal>
   </div>
  </div>
 );
}
