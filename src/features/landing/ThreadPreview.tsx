/**
 * Hero visual: the real mailbox in miniature. A thread list across three
 * providers with one open suggestion from Mole, drawn in code with plausible
 * data. Decorative, so hidden from assistive tech.
 */
const THREADS = [
  { account: 'Gmail', dot: 'bg-red-500', from: 'Kavya Raghunathan', subject: 'Re: Offsite dates', time: '09:47', unread: true, active: true },
  { account: 'Outlook', dot: 'bg-sky-500', from: 'HDFC Bank', subject: 'Statement ready for March', time: '09:41', unread: true, active: false },
  { account: 'IMAP', dot: 'bg-slate-400', from: 'Ravi Menon', subject: 'Invoice 2291 attached', time: 'Tue', unread: false, active: false },
  { account: 'Gmail', dot: 'bg-red-500', from: 'Priya Nair', subject: 'Contract redlines', time: 'Tue', unread: false, active: false },
  { account: 'Outlook', dot: 'bg-sky-500', from: 'Dev Patel', subject: 'Standup notes', time: 'Mon', unread: false, active: false },
] as const;

export default function ThreadPreview() {
  return (
    <div
      className="overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-slate-900/[0.08] dark:bg-slate-900 dark:shadow-lift-dark dark:ring-white/10"
      aria-hidden="true"
    >
      <div className="flex h-10 items-center justify-between border-b border-slate-900/[0.08] px-4 dark:border-white/10">
        <span className="text-sm font-medium text-slate-900 dark:text-slate-50">Inbox</span>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">3 accounts</span>
      </div>

      <ul>
        {THREADS.map((t) => (
          <li
            key={t.subject}
            className={`flex h-14 items-center gap-3 border-b border-slate-900/[0.06] px-4 last:border-b-0 dark:border-white/[0.06] ${
              t.active ? 'bg-slate-100 dark:bg-slate-800' : ''
            }`}
          >
            <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${t.unread ? 'bg-brand-600 dark:bg-brand-400' : 'bg-transparent'}`} />
            <div className="min-w-0 flex-1">
              <p className={`truncate text-sm ${t.unread ? 'font-medium text-slate-900 dark:text-slate-50' : 'text-slate-700 dark:text-slate-300'}`}>
                {t.from}
              </p>
              <p className="truncate text-sm text-slate-500 dark:text-slate-400">{t.subject}</p>
            </div>
            <span className="flex flex-shrink-0 items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
              <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
              {t.time}
            </span>
          </li>
        ))}
      </ul>

      <div className="border-t border-slate-900/[0.08] bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-slate-950/40">
        <p className="font-mono text-xs text-slate-500 dark:text-slate-400">Suggested reply to Kavya Raghunathan</p>
        <p className="mt-1.5 text-sm leading-6 text-slate-700 dark:text-slate-300">
          Thursday works. Dinner at 8pm is fine with me.
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Not sent. Review and send yourself.</p>
      </div>
    </div>
  );
}
