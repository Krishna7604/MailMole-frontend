// Per-account identity hues for the inbox.
//
// Design note (see docs/design/design-system.md): indigo remains the single
// ACTION accent (selection, primary buttons, focus rings). These hues are
// account identity only — every mail from the same account shares its hue
// (avatar circle, unread dot, "N new" pill, account button), so accounts are
// told apart at a glance while everything else stays quiet.
//
// All Tailwind classes below are complete string literals (never
// interpolated) so the compiler picks them up. The hash is stable: an
// account keeps its hue across renders and sessions.

export interface AccountTheme {
  /** Avatar circle background */
  avatar: string;
  /** Avatar initial color */
  avatarText: string;
  /** Unread dot background */
  dot: string;
  /** "N new" pill: background + text */
  pill: string;
}

const THEMES: AccountTheme[] = [
  { avatar: 'bg-indigo-100 dark:bg-indigo-500/20', avatarText: 'text-indigo-700 dark:text-indigo-300', dot: 'bg-indigo-600', pill: 'bg-indigo-600 text-white' },
  { avatar: 'bg-sky-100 dark:bg-sky-500/20', avatarText: 'text-sky-700 dark:text-sky-300', dot: 'bg-sky-500', pill: 'bg-sky-500 text-white' },
  { avatar: 'bg-emerald-100 dark:bg-emerald-500/20', avatarText: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500', pill: 'bg-emerald-500 text-white' },
  { avatar: 'bg-amber-100 dark:bg-amber-500/20', avatarText: 'text-amber-700 dark:text-amber-300', dot: 'bg-amber-500', pill: 'bg-amber-500 text-white' },
  { avatar: 'bg-rose-100 dark:bg-rose-500/20', avatarText: 'text-rose-700 dark:text-rose-300', dot: 'bg-rose-500', pill: 'bg-rose-500 text-white' },
  { avatar: 'bg-violet-100 dark:bg-violet-500/20', avatarText: 'text-violet-700 dark:text-violet-300', dot: 'bg-violet-500', pill: 'bg-violet-500 text-white' },
  { avatar: 'bg-teal-100 dark:bg-teal-500/20', avatarText: 'text-teal-700 dark:text-teal-300', dot: 'bg-teal-500', pill: 'bg-teal-500 text-white' },
  { avatar: 'bg-orange-100 dark:bg-orange-500/20', avatarText: 'text-orange-700 dark:text-orange-300', dot: 'bg-orange-500', pill: 'bg-orange-500 text-white' },
];

function hashString(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Stable identity hue for an account id (numeric since the bigint migration). */
export function accountTheme(accountId: string | number): AccountTheme {
  return THEMES[hashString(String(accountId ?? '')) % THEMES.length];
}
