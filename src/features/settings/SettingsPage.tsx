import { useState } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import Reveal from '../../components/motion/Reveal';
import { useAuthStore } from '../../store/useAuthStore';
import { useContacts, useRestrictedContacts, useSetRestricted } from '../../lib/api/contacts';
import { usePreferences, useUpdateViewConfig } from '../../lib/api/preferences';
import { resolveViewConfig } from '../../lib/viewConfig';
import type { AccentName, ThemeMode } from '../../lib/viewConfig';

const ACCENTS: { name: AccentName; dot: string; label: string }[] = [
  { name: 'indigo', dot: 'bg-[#1f6b70]', label: 'Petrol' },
  { name: 'violet', dot: 'bg-[#7c3aed]', label: 'Violet' },
  { name: 'teal', dot: 'bg-[#0d9488]', label: 'Teal' },
  { name: 'rose', dot: 'bg-[#e11d48]', label: 'Rose' },
  { name: 'sky', dot: 'bg-[#0284c7]', label: 'Sky' },
];

function Appearance() {
  const { data: prefs } = usePreferences();
  const { mutate: save, isPending } = useUpdateViewConfig();
  const config = resolveViewConfig(prefs?.viewConfig);

  const patch = (override: Record<string, unknown>) => {
    save({ ...config, ...override } as Record<string, unknown>);
  };
  const setTheme = (theme: ThemeMode) => patch({ theme });
  const setAccent = (accent: AccentName) => patch({ accent });

  const themeBtn = (mode: ThemeMode, label: string) => (
    <button
      key={mode}
      type="button"
      disabled={isPending}
      onClick={() => setTheme(mode)}
      aria-pressed={config.theme === mode}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
        config.theme === mode
          ? 'bg-brand-600 text-white dark:bg-brand-400 dark:text-slate-950'
          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="card overflow-hidden">
      <div className="px-6 py-5">
        <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">Appearance</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 ">
          Light or dark, plus the accent color. You can also ask Mole.
        </p>
      </div>
      <div className="border-t border-slate-900/[0.08] px-6 py-5 space-y-6 dark:border-white/10">
        <div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 ">Theme</p>
          <div className="mt-2 flex gap-2">
            {themeBtn('light', 'Light')}
            {themeBtn('dark', 'Dark')}
          </div>
        </div>
        <div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 ">Accent color</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.name}
                type="button"
                disabled={isPending}
                onClick={() => setAccent(a.name)}
                title={a.label}
                aria-label={`${a.label} accent`}
                aria-pressed={config.accent === a.name}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 ease-[var(--ease-spring)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                  config.accent === a.name ? 'ring-2 ring-slate-900/40 ring-offset-2 dark:ring-white/50 dark:ring-offset-slate-900' : ''
                } ${a.dot}`}
              >
                {config.accent === a.name && (
                  <svg viewBox="0 0 12 12" className="h-4 w-4 text-white" fill="none" aria-hidden="true">
                    <path d="M2.5 6.2 4.8 8.5 9.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function RestrictedContacts() {
 const [q, setQ] = useState('');
 const { data: results = [], isLoading: searching } = useContacts(q);
 const { data: restricted = [], isLoading: loadingRestricted } = useRestrictedContacts();
 const { mutate: setRestricted, isPending } = useSetRestricted();

 return (
  <div className="card overflow-hidden">
   <div className="px-6 py-5">
    <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">Restricted contacts</h2>
    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 ">
     Mail involving these contacts is never sent to any AI feature: no labels,
     summaries, briefs, or drafts. It stays fully usable everywhere else.
    </p>
   </div>
   <div className="border-t border-slate-900/[0.08] px-6 py-5 dark:border-white/10">
    <label htmlFor="contact-search" className="text-sm font-medium text-slate-700 dark:text-slate-200 ">
     Find a contact to restrict
    </label>
    <div className="relative mt-2">
     <MagnifyingGlassIcon weight="regular" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400 " aria-hidden="true" />
     <input
      id="contact-search"
      value={q}
      onChange={(e) => setQ(e.target.value)}
      placeholder="Name or email"
      autoComplete="off"
      className="field !py-2.5 !pl-9 !pr-3 !text-sm"
     />
    </div>
    {q.trim() !== '' && (
     <ul className="mt-4 divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
      {searching ? (
       <li className="py-3 text-sm text-slate-500 dark:text-slate-400 ">Searching…</li>
      ) : results.length === 0 ? (
       <li className="py-3 text-sm text-slate-500 dark:text-slate-400 ">No contacts match “{q.trim()}”</li>
      ) : (
       results.map((c) => (
        <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
         <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100 ">{c.name || c.email}</p>
          {c.name && <p className="truncate text-xs text-slate-500 dark:text-slate-400 ">{c.email}</p>}
         </div>
         <button
          type="button"
          disabled={isPending || c.isRestricted}
          onClick={() => setRestricted({ contactId: c.id, restricted: true })}
          className="flex-shrink-0 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors duration-150 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
         >
          {c.isRestricted ? 'Restricted' : 'Restrict'}
         </button>
        </li>
       ))
      )}
     </ul>
    )}
   </div>
   <div className="border-t border-slate-900/[0.08] px-6 py-5 dark:border-white/10">
    <h3 className="text-sm font-medium text-slate-700 dark:text-slate-200 ">
     Restricted ({loadingRestricted ? '…' : restricted.length})
    </h3>
    {restricted.length === 0 ? (
     <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 ">Nobody restricted. All mail is available to AI features.</p>
    ) : (
     <ul className="mt-3 divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
      {restricted.map((c) => (
       <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
        <div className="min-w-0">
         <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100 ">{c.name || c.email}</p>
         {c.name && <p className="truncate text-xs text-slate-500 dark:text-slate-400 ">{c.email}</p>}
        </div>
        <button
         type="button"
         disabled={isPending}
         onClick={() => setRestricted({ contactId: c.id, restricted: false })}
         className="chip flex-shrink-0 text-brand-700 hover:bg-slate-100 dark:text-brand-300 dark:hover:bg-slate-800 disabled:opacity-50"
        >
         Remove
        </button>
       </li>
      ))}
     </ul>
    )}
   </div>
  </div>
 );
}

export default function SettingsPage() {
 const user = useAuthStore((state) => state.user);

 return (
   <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
    <Reveal>
     <h1 className="text-3xl font-medium leading-[1.15] text-slate-900 text-balance dark:text-slate-50">
      Settings
     </h1>
     <p className="mt-2 max-w-[52ch] text-base leading-7 text-slate-600 dark:text-slate-400">
      Your profile and preferences.
     </p>
    </Reveal>

    <Reveal delay={60} className="mt-8">
     <div className="card overflow-hidden">
      <div className="px-6 py-5">
       <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">Profile</h2>
      </div>
      <div className="border-t border-slate-900/[0.08] px-6 py-5 dark:border-white/10">
       <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
         <dt className="text-sm text-slate-500 dark:text-slate-400">Name</dt>
         <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
          {user?.name || '—'}
         </dd>
        </div>
        <div>
         <dt className="text-sm text-slate-500 dark:text-slate-400">Email</dt>
         <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">{user?.email}</dd>
        </div>
       </dl>
      </div>
     </div>
    </Reveal>

    <Reveal delay={120} className="mt-4">
     <Appearance />
    </Reveal>

    <Reveal delay={180} className="mt-4">
     <RestrictedContacts />
    </Reveal>
   </div>
  );
 }
