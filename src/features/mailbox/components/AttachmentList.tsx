import { useState } from 'react';
import { DownloadSimpleIcon, EyeIcon, PaperclipIcon } from '@phosphor-icons/react';
import { canPreviewAttachment, openAttachment } from '../../../lib/api/threads';
import AttachmentPreview from './AttachmentPreview';
import { formatBytes } from '../../../lib/format';
import type { EmailAttachment } from '../../../types/threads';

/** Files on a received or sent message: download, or preview when the browser can show it. */
export default function AttachmentList({ attachments }: { attachments: EmailAttachment[] }) {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<EmailAttachment | null>(null);

  if (attachments.length === 0) return null;

  const open = async (att: EmailAttachment, mode: 'download' | 'view') => {
    if (mode === 'view') {
      setPreviewing(att);
      return;
    }
    setBusy(att.id);
    setError(null);
    try {
      await openAttachment(att, mode);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t open that file — try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-2">
      <ul className="flex flex-wrap gap-2" aria-label="Attachments">
        {attachments.map((att) => {
          // Optimistic (just-sent) rows have no server file yet.
          const ready = att.url !== '';
          return (
            <li
              key={att.id}
              className="flex max-w-full items-center gap-1 rounded-lg border border-slate-900/[0.08] bg-slate-50 py-1 pl-2.5 pr-1 text-xs dark:border-white/10 dark:bg-slate-800/60"
            >
              <PaperclipIcon weight="regular" className="h-3.5 w-3.5 flex-shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span className="min-w-0 max-w-[14rem] truncate font-medium text-slate-800 dark:text-slate-100" title={att.filename}>
                {att.filename}
              </span>
              <span className="font-tabular flex-shrink-0 text-slate-500 dark:text-slate-400">{formatBytes(att.size)}</span>
              {canPreviewAttachment(att.contentType) && (
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => void open(att, 'view')}
                  aria-label={`Preview ${att.filename}`}
                  title="Preview"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-50"
                >
                  <EyeIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                disabled={!ready || busy === att.id}
                onClick={() => void open(att, 'download')}
                aria-label={`Download ${att.filename}`}
                title="Download"
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-50"
              >
                {busy === att.id ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/40 border-t-current" aria-hidden="true" />
                ) : (
                  <DownloadSimpleIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {previewing && <AttachmentPreview attachment={previewing} onClose={() => setPreviewing(null)} />}
      {error && (
        <p className="mt-1.5 text-xs text-red-700 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
