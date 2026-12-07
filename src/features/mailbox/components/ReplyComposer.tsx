import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ArrowBendUpLeftIcon,
  ArrowBendDoubleUpLeftIcon,
  ArrowBendUpRightIcon,
  CaretDownIcon,
  MinusIcon,
  PaperclipIcon,
  PaperPlaneTiltIcon,
  PencilSimpleLineIcon,
  SmileyIcon,
  TextAaIcon,
  TrashIcon,
  XIcon,
} from '@phosphor-icons/react';
import ComposerEditor from './ComposerEditor';
import type { ComposerHandle } from './ComposerEditor';
import RecipientInput from './RecipientInput';
import { useSendMessage } from '../../../lib/api/threads';
import { useAccounts } from '../../../lib/api/accounts';
import { requestDraft, draftTextToHtml } from '../../../lib/api/draft';
import type { DraftMode } from '../../../lib/api/draft';
import { formatBytes } from '../../../lib/format';
import {
  clearDraft,
  composeDefaults,
  hasOthers,
  isValidEmail,
  lastIncoming,
  loadDraft,
  saveDraft,
} from '../../../lib/replyDraft';
import type { ComposeMode } from '../../../lib/replyDraft';
import { useToastStore } from '../../../store/useToastStore';
import type { EmailThread, SendMessageRequest } from '../../../types/threads';

// Gmail's per-message limit; the server enforces it too.
const MAX_ATTACH_BYTES = 25 * 1024 * 1024;

const EMOJI = [
  '😀', '😁', '😂', '🙂', '😉', '😊', '😍', '🤔', '😅', '😢', '😮', '😎',
  '👍', '👎', '👏', '🙏', '🙌', '💪', '👋', '✅', '❌', '⭐', '🔥', '🎉',
  '❤️', '💡', '📎', '📅', '⏰', '📌', '🚀', '✨', '👀', '🤝', '💬', '☕',
];

const MODE_LABEL: Record<ComposeMode, string> = { reply: 'Reply', replyAll: 'Reply all', forward: 'Forward' };

export interface ReplyComposerHandle {
  /** Open (or focus) the composer; used by the "Reply" chip. */
  open: (mode?: ComposeMode) => void;
}

interface ReplyComposerProps {
  thread: EmailThread;
  accountId?: number;
  /** Called after a successful send so the thread view can follow the new message. */
  onSent: () => void;
}

const iconBtn =
  'flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50';

const rowLabel = 'w-14 flex-shrink-0 pt-1.5 text-xs text-slate-500 dark:text-slate-400';

const ReplyComposer = forwardRef<ReplyComposerHandle, ReplyComposerProps>(function ReplyComposer(
  { thread, accountId, onSent },
  ref,
) {
  const { data: accounts = [] } = useAccounts();
  const { mutate: sendMessage, isPending: isSending, isError: isSendError, error: sendError, reset: resetSend } = useSendMessage();
  const showToast = useToastStore((s) => s.show);
  const composerRef = useRef<ComposerHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const myAddresses = useMemo(() => new Set(accounts.map((a) => a.emailAddress.toLowerCase())), [accounts]);
  const sendAccount = accounts.find((a) => a.id === (thread.accountId || accountId));
  const canReplyAll = useMemo(() => hasOthers(thread, myAddresses), [thread, myAddresses]);

  // A saved draft reopens the composer exactly as it was left.
  const saved = useMemo(() => loadDraft(thread.id), [thread.id]);
  const [expanded, setExpanded] = useState(Boolean(saved));
  const [mode, setMode] = useState<ComposeMode>(saved?.mode ?? 'reply');
  const [to, setTo] = useState<string[]>(saved?.to ?? []);
  const [cc, setCc] = useState<string[]>(saved?.cc ?? []);
  const [bcc, setBcc] = useState<string[]>(saved?.bcc ?? []);
  const [subject, setSubject] = useState(saved?.subject ?? '');
  const [showCc, setShowCc] = useState((saved?.cc.length ?? 0) > 0);
  const [showBcc, setShowBcc] = useState((saved?.bcc.length ?? 0) > 0);
  const [initialHtml, setInitialHtml] = useState(saved?.html ?? '');
  const [restored, setRestored] = useState(Boolean(saved));
  const [hasContent, setHasContent] = useState(Boolean(saved));
  const [showFormatting, setShowFormatting] = useState(true);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(saved?.savedAt ?? null);
  const htmlRef = useRef(saved?.html ?? '');
  const [htmlTick, setHtmlTick] = useState(0);
  const quotedForward = useRef(saved?.mode === 'forward');

  // AI draft helper (unchanged behaviour: results land in the editor).
  const [aiOpen, setAiOpen] = useState(false);
  const [drafting, setDrafting] = useState<string | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const applyDefaults = useCallback(
    (next: ComposeMode, withBody: boolean) => {
      const d = composeDefaults(thread, next, myAddresses);
      setMode(next);
      setTo(d.to);
      setCc(d.cc);
      setBcc([]);
      setShowCc(d.cc.length > 0);
      setShowBcc(false);
      setSubject(d.subject);
      if (next === 'forward' && !quotedForward.current) {
        quotedForward.current = true;
        if (withBody) setInitialHtml(d.bodyHtml);
        else composerRef.current?.insertDraft(d.bodyHtml);
      }
    },
    [thread, myAddresses],
  );

  const open = useCallback(
    (next: ComposeMode = 'reply') => {
      if (!expanded) {
        quotedForward.current = false;
        applyDefaults(next, true);
        setExpanded(true);
        setRestored(false);
      }
      // Focus the editor (or the recipient field for a forward) once it exists.
      requestAnimationFrame(() => composerRef.current?.focus());
    },
    [expanded, applyDefaults],
  );

  useImperativeHandle(ref, () => ({ open }), [open]);

  const switchMode = (next: ComposeMode) => {
    if (next === mode) return;
    applyDefaults(next, false);
  };

  // Autosave: ~1s after the last change, only when there is something to keep.
  useEffect(() => {
    if (!expanded) return;
    const t = window.setTimeout(() => {
      if (hasContent) {
        saveDraft(thread.id, { mode, to, cc, bcc, subject, html: htmlRef.current, savedAt: Date.now() });
        setSavedAt(Date.now());
      }
    }, 1000);
    return () => window.clearTimeout(t);
  }, [expanded, hasContent, mode, to, cc, bcc, subject, htmlTick, thread.id]);

  const reset = () => {
    composerRef.current?.clear();
    clearDraft(thread.id);
    setFiles([]);
    setFileError(null);
    setFormError(null);
    setTo([]);
    setCc([]);
    setBcc([]);
    setSubject('');
    setInitialHtml('');
    htmlRef.current = '';
    setHasContent(false);
    setSavedAt(null);
    setRestored(false);
    setConfirmDiscard(false);
    setAiOpen(false);
    setSuggestions([]);
    quotedForward.current = false;
    setExpanded(false);
    resetSend();
  };

  const discard = () => {
    if (hasContent && !confirmDiscard) {
      setConfirmDiscard(true);
      window.setTimeout(() => setConfirmDiscard(false), 3500);
      return;
    }
    reset();
  };

  const addFiles = (picked: FileList | null) => {
    if (!picked) return;
    const next = [...files, ...Array.from(picked)];
    const total = next.reduce((n, f) => n + f.size, 0);
    if (total > MAX_ATTACH_BYTES) {
      setFileError(`Attachments can total 25 MB; these are ${formatBytes(total)}. Remove some and try again.`);
      return;
    }
    setFileError(null);
    setFiles(next);
  };

  const send = (e?: React.FormEvent | React.KeyboardEvent) => {
    e?.preventDefault();
    if (isSending) return;
    const sendAccountId = thread.accountId || accountId;
    if (!sendAccountId) return;
    const bad = [...to, ...cc, ...bcc].filter((a) => !isValidEmail(a));
    if (to.length === 0) {
      setFormError('Add at least one recipient.');
      return;
    }
    if (bad.length > 0) {
      setFormError(`${bad[0]} isn’t a valid email address. Fix or remove it to send.`);
      return;
    }
    if (!hasContent) {
      setFormError('Write a message first.');
      return;
    }
    setFormError(null);
    resetSend();
    const request: SendMessageRequest = {
      // A forward starts a new conversation; a reply stays in this thread.
      threadId: mode === 'forward' ? undefined : thread.id,
      accountId: sendAccountId,
      to,
      cc: cc.length ? cc : undefined,
      bcc: bcc.length ? bcc : undefined,
      subject: subject.trim() || '(no subject)',
      body: '',
      htmlBody: composerRef.current?.getHtml() ?? '',
      attachments: files,
    };
    sendMessage(request, {
      onSuccess: () => {
        reset();
        onSent();
        showToast({ message: mode === 'forward' ? 'Message forwarded' : 'Message sent' });
      },
      // On failure nothing is cleared: the draft stays, the error shows with a retry.
    });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') send(e);
  };

  const runDraft = (m: DraftMode) => {
    if (drafting) return;
    const text = m === 'rephrase' ? (composerRef.current?.getText() ?? '') : '';
    if (m === 'rephrase' && !text.trim()) return;
    setDrafting(m);
    setDraftError(null);
    setSuggestions([]);
    void requestDraft(thread.id, { mode: m, text })
      .then((res) => {
        if (res.refused) {
          setDraftError(
            res.refused === 'restricted'
              ? 'Unavailable for threads with restricted contacts.'
              : 'The thread content looks suspicious, so AI skipped it.',
          );
        } else if (res.options) {
          setSuggestions(res.options);
        } else if (res.text) {
          composerRef.current?.insertDraft(draftTextToHtml(res.text));
          setAiOpen(false);
        }
      })
      .catch((err: unknown) => setDraftError(err instanceof Error ? err.message : 'Draft failed — try again.'))
      .finally(() => setDrafting(null));
  };

  // Name the person being answered, not me.
  const lastFrom = lastIncoming(thread.messages, myAddresses)?.from[0];
  const replyTargetName = lastFrom?.name || lastFrom?.address || 'everyone';

  // ---- collapsed: one quiet bar --------------------------------------------
  if (!expanded) {
    return (
      <div className="border-t border-slate-100 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => open('reply')}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-slate-900/[0.1] px-4 py-2 text-left text-sm text-slate-500 transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-white/15 dark:text-slate-400 dark:hover:bg-slate-800/60"
          >
            <ArrowBendUpLeftIcon weight="regular" className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span className="truncate">Reply to {replyTargetName}</span>
          </button>
          {canReplyAll && (
            <button type="button" onClick={() => open('replyAll')} className="chip border border-slate-900/[0.1] text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-slate-800">
              <ArrowBendDoubleUpLeftIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
              Reply all
            </button>
          )}
          <button type="button" onClick={() => open('forward')} className="chip border border-slate-900/[0.1] text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-slate-800">
            <ArrowBendUpRightIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
            Forward
          </button>
        </div>
      </div>
    );
  }

  // ---- expanded: the full composer ------------------------------------------
  return (
    <section
      aria-label="Compose"
      onKeyDown={onKeyDown}
      className="flex max-h-[75vh] flex-col border-t border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-1.5 dark:border-slate-800">
        <div className="flex items-center gap-1" role="tablist" aria-label="Compose as">
          {(['reply', ...(canReplyAll ? ['replyAll'] : []), 'forward'] as ComposeMode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={`rounded-lg px-2.5 py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                mode === m
                  ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-50'
                  : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/60'
              }`}
            >
              {MODE_LABEL[m]}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setExpanded(false)} aria-label="Minimize composer" title="Minimize (your draft is kept)" className={iconBtn}>
          <MinusIcon weight="regular" className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* Recipient details */}
        <div className="space-y-0.5 border-b border-slate-100 px-4 py-2 dark:border-slate-800">
          <div className="flex items-start gap-2">
            <span className={rowLabel}>From</span>
            <p className="min-w-0 flex-1 truncate pt-1.5 text-sm text-slate-700 dark:text-slate-200" title="Replies go out from the account that received the mail">
              {sendAccount?.emailAddress ?? 'This account'}
            </p>
          </div>
          <div className="flex items-start gap-2">
            <label className={rowLabel} htmlFor="compose-to">To</label>
            <div id="compose-to" className="min-w-0 flex-1">
              <RecipientInput label="To" values={to} onChange={setTo} autoFocus={mode === 'forward'} placeholder={mode === 'forward' ? 'Add recipients' : undefined} />
            </div>
            <div className="flex flex-shrink-0 gap-1 pt-1">
              {!showCc && (
                <button type="button" onClick={() => setShowCc(true)} className="rounded-md px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50">
                  Cc
                </button>
              )}
              {!showBcc && (
                <button type="button" onClick={() => setShowBcc(true)} className="rounded-md px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-50">
                  Bcc
                </button>
              )}
            </div>
          </div>
          {showCc && (
            <div className="flex items-start gap-2">
              <span className={rowLabel}>Cc</span>
              <RecipientInput label="Cc" values={cc} onChange={setCc} />
            </div>
          )}
          {showBcc && (
            <div className="flex items-start gap-2">
              <span className={rowLabel}>Bcc</span>
              <RecipientInput label="Bcc" values={bcc} onChange={setBcc} />
            </div>
          )}
          <div className="flex items-start gap-2">
            <label htmlFor="compose-subject" className={rowLabel}>Subject</label>
            <input
              id="compose-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              autoComplete="off"
              className="h-7 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
              placeholder="Subject"
            />
          </div>
        </div>

        {/* AI draft helper */}
        {!thread.hasRestricted && (
          <div className="px-4 pt-2">
            <button
              type="button"
              onClick={() => setAiOpen((v) => !v)}
              aria-expanded={aiOpen}
              title="Let AI draft a reply from this thread"
              className="chip text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <PencilSimpleLineIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
              Draft with AI
              <CaretDownIcon weight="regular" className={`h-3.5 w-3.5 transition-transform ${aiOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {aiOpen && (
              <div className="flex flex-wrap items-center gap-1.5 px-1 pb-1 pt-2" role="group" aria-label="AI write options">
                {(
                  [
                    { mode: 'generate', label: 'Generate' },
                    { mode: 'rephrase', label: 'Rephrase' },
                    { mode: 'suggest', label: 'Suggest' },
                    { mode: 'quick-reply', label: 'Quick reply' },
                  ] as { mode: DraftMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.mode}
                    type="button"
                    disabled={drafting !== null || (m.mode === 'rephrase' && !hasContent)}
                    title={m.mode === 'rephrase' && !hasContent ? 'Type your draft first, then rephrase it' : m.label}
                    onClick={() => runDraft(m.mode)}
                    className="chip bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {drafting === m.mode ? 'Writing…' : m.label}
                  </button>
                ))}
              </div>
            )}
            {draftError && <p className="px-1 pb-1 pt-1 text-xs text-red-700 dark:text-red-400">{draftError}</p>}
            {suggestions.length > 0 && (
              <div className="flex flex-col gap-1.5 px-1 pb-2 pt-1">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      composerRef.current?.insertDraft(draftTextToHtml(s));
                      setSuggestions([]);
                      setAiOpen(false);
                    }}
                    className="rounded-lg bg-slate-100 px-3 py-2.5 text-left text-sm leading-5 text-slate-800 transition-colors duration-150 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="px-4 py-2">
          <ComposerEditor
            ref={composerRef}
            placeholder={mode === 'forward' ? 'Add a message…' : 'Write your reply…'}
            showToolbar={showFormatting}
            initialHtml={initialHtml}
            onContentChange={setHasContent}
            onHtmlChange={(h) => {
              htmlRef.current = h;
              setHtmlTick((n) => n + 1);
            }}
          />
          {mode === 'forward' && (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              The original text is included. Its attachments aren’t; add them with the paperclip.
            </p>
          )}
        </div>

        {files.length > 0 && (
          <ul className="flex flex-wrap gap-2 px-4 pb-2" aria-label="Files to attach">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex max-w-full items-center gap-1.5 rounded-lg border border-slate-900/[0.08] bg-slate-50 py-1 pl-2.5 pr-1 text-xs dark:border-white/10 dark:bg-slate-800/60">
                <PaperclipIcon weight="regular" className="h-3.5 w-3.5 flex-shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span className="min-w-0 max-w-[12rem] truncate font-medium text-slate-800 dark:text-slate-100" title={f.name}>{f.name}</span>
                <span className="font-tabular flex-shrink-0 text-slate-500 dark:text-slate-400">{formatBytes(f.size)}</span>
                <button
                  type="button"
                  onClick={() => { setFiles(files.filter((_, k) => k !== i)); setFileError(null); }}
                  aria-label={`Remove ${f.name}`}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-50"
                >
                  <XIcon weight="regular" className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {(fileError || formError || isSendError || restored) && (
        <div className="space-y-1 px-4 pb-1" aria-live="polite">
          {restored && !formError && !isSendError && (
            <p className="text-xs text-slate-500 dark:text-slate-400">Draft restored from your last visit.</p>
          )}
          {fileError && <p className="text-xs text-red-700 dark:text-red-400" role="alert">{fileError}</p>}
          {formError && <p className="text-xs text-red-700 dark:text-red-400" role="alert">{formError}</p>}
          {isSendError && (
            <p className="text-xs text-red-700 dark:text-red-400" role="alert">
              {sendError instanceof Error ? sendError.message : 'Couldn’t send.'} Your draft is kept.{' '}
              <button type="button" onClick={() => send()} className="link-action">Try again</button>
            </p>
          )}
        </div>
      )}

      {/* Bottom bar: send, then the tools, then draft state */}
      <div className="relative flex items-center gap-1 border-t border-slate-100 px-3 py-2 dark:border-slate-800">
        <button
          type="button"
          onClick={() => send()}
          disabled={isSending}
          aria-label={isSending ? 'Sending…' : 'Send'}
          className="btn-primary !h-9 !w-auto gap-2 !px-4 disabled:opacity-50"
        >
          {isSending ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/40 border-t-current" aria-hidden="true" />
          ) : (
            <PaperPlaneTiltIcon weight="regular" className="h-4 w-4" aria-hidden="true" />
          )}
          {isSending ? 'Sending…' : 'Send'}
        </button>
        <span className="mr-2 hidden text-xs text-slate-500 dark:text-slate-400 sm:inline" aria-hidden="true">
          <span className="keycap">⌘↵</span>
        </span>

        <button
          type="button"
          onClick={() => setShowFormatting((v) => !v)}
          aria-pressed={showFormatting}
          aria-label="Formatting options"
          title="Formatting options"
          className={`${iconBtn} ${showFormatting ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-50' : ''}`}
        >
          <TextAaIcon weight="regular" className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
        />
        <button type="button" onClick={() => fileInputRef.current?.click()} aria-label="Attach files" title="Attach files" className={iconBtn}>
          <PaperclipIcon weight="regular" className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setEmojiOpen((v) => !v)}
            aria-haspopup="true"
            aria-expanded={emojiOpen}
            aria-label="Insert emoji"
            title="Insert emoji"
            className={iconBtn}
          >
            <SmileyIcon weight="regular" className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          {emojiOpen && (
            <div role="group" aria-label="Emoji" className="absolute bottom-full left-0 z-30 mb-1 grid w-64 grid-cols-6 gap-0.5 rounded-xl border border-slate-900/[0.08] bg-white p-1.5 shadow-lift dark:border-white/10 dark:bg-slate-900 dark:shadow-lift-dark">
              {EMOJI.map((em) => (
                <button
                  key={em}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { composerRef.current?.insertText(em); setEmojiOpen(false); composerRef.current?.focus(); }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-lg hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-slate-800"
                >
                  {em}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="ml-auto mr-1 hidden text-xs text-slate-500 dark:text-slate-400 sm:inline" aria-live="polite">
          {savedAt ? 'Draft saved' : ''}
        </span>
        <button
          type="button"
          onClick={discard}
          aria-label={confirmDiscard ? 'Confirm discard draft' : 'Discard draft'}
          title="Discard draft"
          className={confirmDiscard ? 'chip bg-red-600 !text-white hover:bg-red-700' : iconBtn}
        >
          {confirmDiscard ? 'Discard?' : <TrashIcon weight="regular" className="h-[18px] w-[18px]" aria-hidden="true" />}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">{isSending ? 'Sending message…' : ''}</span>
    </section>
  );
});

export default ReplyComposer;
