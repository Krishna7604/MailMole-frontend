import { ShieldCheckIcon } from '@phosphor-icons/react';

/**
 * Capabilities as a definition list: a label column and a description
 * column separated by hairlines. No cards, no icons per row.
 */
const CAPABILITIES = [
  {
    label: 'Accounts',
    title: 'Every account in one timeline',
    body: 'Gmail, Outlook, and any IMAP mailbox thread into a single list. Switch accounts without switching tabs.',
  },
  {
    label: 'Reading',
    title: 'Threads read like conversations',
    body: 'Each thread is a left-aligned stack, newest last, with the sender and attachments intact.',
  },
  {
    label: 'Triage',
    title: 'Suggestions that ask first',
    body: 'Summaries, labels, and reply drafts are suggestions. Restricted contacts are never sent to a model at all.',
  },
  {
    label: 'Sync',
    title: 'Polls every two minutes',
    body: 'A background job checks each connected account for new mail and files it without you hitting refresh.',
  },
] as const;

const TRUST_POINTS = [
  'OAuth tokens encrypted at rest',
  'Restricted contacts excluded from AI',
  'Send and delete always need a click',
];

export default function CapabilityGrid() {
  return (
    <>
      <dl className="border-t border-slate-900/[0.08] dark:border-white/10">
        {CAPABILITIES.map((cap) => (
          <div
            key={cap.title}
            className="grid grid-cols-1 gap-2 border-b border-slate-900/[0.08] py-6 dark:border-white/10 lg:grid-cols-12 lg:gap-8"
          >
            <dt className="font-mono text-xs leading-6 text-slate-500 dark:text-slate-400 lg:col-span-2">
              {cap.label}
            </dt>
            <dd className="lg:col-span-4">
              <p className="text-lg font-medium text-slate-900 dark:text-slate-50">{cap.title}</p>
            </dd>
            <dd className="max-w-prose text-base leading-7 text-slate-600 dark:text-slate-400 lg:col-span-6">
              {cap.body}
            </dd>
          </div>
        ))}
      </dl>

      <ul className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-8">
        {TRUST_POINTS.map((point) => (
          <li key={point} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <ShieldCheckIcon weight="regular" className="h-4 w-4 flex-shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            {point}
          </li>
        ))}
      </ul>
    </>
  );
}
