import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DownloadSimpleIcon, XIcon } from '@phosphor-icons/react';
import { apiClient } from '../../../lib/api/client';
import { openAttachment } from '../../../lib/api/threads';
import { formatBytes } from '../../../lib/format';
import type { EmailAttachment } from '../../../types/threads';

type Loaded = { kind: 'image' | 'pdf'; url: string } | { kind: 'text'; text: string };

/**
 * Full-screen overlay that shows an attachment without downloading it.
 * PDFs open in the browser's own viewer, which asks for the password itself
 * when the file is protected. Other types fall back to Download.
 */
export default function AttachmentPreview({ attachment, onClose }: { attachment: EmailAttachment; onClose: () => void }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let objectUrl: string | undefined;
    let cancelled = false;
    const path = attachment.url.replace(/^\/api/, '');
    apiClient
      .getBlob(`${path}?inline=1`)
      .then(async (raw) => {
        if (cancelled) return;
        const type = attachment.contentType.toLowerCase();
        if (type === 'text/plain') {
          setLoaded({ kind: 'text', text: await raw.text() });
          return;
        }
        objectUrl = URL.createObjectURL(new Blob([raw], { type }));
        setLoaded({ kind: type === 'application/pdf' ? 'pdf' : 'image', url: objectUrl });
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Couldn’t load that file.'));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment]);

  // Escape closes only this overlay, not the thread panel underneath.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    closeRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/80 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`Preview of ${attachment.filename}`} onClick={onClose}>
      <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-slate-900/[0.08] px-4 py-2.5 dark:border-white/10">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-50" title={attachment.filename}>{attachment.filename}</p>
            <p className="font-tabular text-xs text-slate-500 dark:text-slate-400">{formatBytes(attachment.size)}</p>
          </div>
          <button
            type="button"
            onClick={() => void openAttachment(attachment, 'download')}
            className="chip flex items-center gap-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <DownloadSimpleIcon className="h-4 w-4" aria-hidden="true" /> Download
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <XIcon className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-slate-100 dark:bg-slate-950">
          {error ? (
            <p className="px-6 text-center text-sm text-red-700 dark:text-red-400" role="alert">{error}</p>
          ) : !loaded ? (
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-400/40 border-t-slate-500" role="status" aria-label="Loading preview" />
          ) : loaded.kind === 'pdf' ? (
            <iframe title={attachment.filename} src={loaded.url} className="h-full w-full border-0 bg-white" />
          ) : loaded.kind === 'image' ? (
            <img src={loaded.url} alt={attachment.filename} className="max-h-full max-w-full object-contain" />
          ) : loaded.kind === 'text' ? (
            <pre className="h-full w-full overflow-auto whitespace-pre-wrap break-words bg-white p-5 text-left text-sm text-slate-800 dark:bg-slate-900 dark:text-slate-100">{loaded.text}</pre>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
