import type { EmailMessage, EmailThread } from '../types/threads';

export type ComposeMode = 'reply' | 'replyAll' | 'forward';

export interface ComposeDefaults {
  to: string[];
  cc: string[];
  subject: string;
  /** HTML put in the editor first (forward quotes the original). */
  bodyHtml: string;
}

const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

export const isValidEmail = (v: string): boolean => EMAIL_RE.test(v);

/** "Ana <ana@x.com>" or "ana@x.com" → "ana@x.com" (lowercased); null if no address. */
export function parseAddress(raw: string): string | null {
  const angle = /<([^<>]+)>/.exec(raw);
  const candidate = (angle ? angle[1] : raw).trim().replace(/^["']|["']$/g, '').toLowerCase();
  return candidate || null;
}

/** Splits pasted "a@x.com, B <b@y.com>; c@z.com" into addresses. */
export function splitAddresses(text: string): string[] {
  const out: string[] = [];
  // Keep "Name <addr>" together: split only on commas/semicolons/newlines outside <>.
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '<') depth++;
    if (ch === '>') depth = Math.max(0, depth - 1);
    if (depth === 0 && /[,;\n]/.test(ch)) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  const flat: string[] = [];
  for (const piece of out) {
    const addr = parseAddress(piece);
    if (!addr) continue;
    // Bare "a@x.com b@y.com" pasted with spaces.
    if (!piece.includes('<') && /\s/.test(addr)) flat.push(...addr.split(/\s+/).filter(Boolean));
    else flat.push(addr);
  }
  return flat;
}

const prefix = (subject: string, tag: 'Re' | 'Fwd'): string => {
  const re = tag === 'Re' ? /^\s*re:\s*/i : /^\s*(fwd?|fw):\s*/i;
  return re.test(subject) ? subject : `${tag}: ${subject}`;
};

const unique = (list: string[]): string[] => [...new Set(list.map((a) => a.toLowerCase()))];

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The message a reply answers: the latest one not sent by one of my addresses. */
export function lastIncoming(messages: EmailMessage[], mine: Set<string>): EmailMessage | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    const from = messages[i].from[0]?.address?.toLowerCase();
    if (from && !mine.has(from)) return messages[i];
  }
  return messages[messages.length - 1];
}

export function composeDefaults(
  thread: EmailThread,
  mode: ComposeMode,
  myAddresses: Set<string>,
): ComposeDefaults {
  const target = lastIncoming(thread.messages, myAddresses);

  if (mode === 'forward') {
    const m = thread.messages[thread.messages.length - 1];
    const header = m
      ? `<p>---------- Forwarded message ---------<br>` +
        `From: ${escapeHtml(m.from.map((f) => (f.name ? `${f.name} <${f.address}>` : f.address)).join(', '))}<br>` +
        `Date: ${escapeHtml(new Date(m.date).toLocaleString())}<br>` +
        `Subject: ${escapeHtml(m.subject)}<br>` +
        `To: ${escapeHtml(m.to.map((t) => t.address).join(', '))}</p>`
      : '';
    return {
      to: [],
      cc: [],
      subject: prefix(thread.subject, 'Fwd'),
      bodyHtml: `<p></p>${header}${m?.htmlBody || `<p>${escapeHtml(m?.body ?? '')}</p>`}`,
    };
  }

  const from = target?.from[0]?.address?.toLowerCase();
  // Replying to my own last message goes to whoever I wrote to.
  const iSentIt = from ? myAddresses.has(from) : false;
  const primary = iSentIt ? (target?.to.map((t) => t.address) ?? []) : from ? [from] : [];
  let to = unique(primary).filter((a) => !myAddresses.has(a));
  let cc: string[] = [];
  if (mode === 'replyAll' && target) {
    to = unique([...to, ...target.to.map((t) => t.address)]).filter((a) => !myAddresses.has(a));
    cc = unique((target.cc ?? []).map((c) => c.address)).filter((a) => !myAddresses.has(a) && !to.includes(a));
  }
  return { to, cc, subject: prefix(thread.subject, 'Re'), bodyHtml: '' };
}

/** How many people a "reply all" would reach beyond a plain reply. */
export function hasOthers(thread: EmailThread, myAddresses: Set<string>): boolean {
  const reply = composeDefaults(thread, 'reply', myAddresses);
  const all = composeDefaults(thread, 'replyAll', myAddresses);
  return all.to.length + all.cc.length > reply.to.length;
}

// ---- local draft autosave ---------------------------------------------

export interface SavedDraft {
  mode: ComposeMode;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  html: string;
  savedAt: number;
}

const key = (threadId: number) => `mailmole-draft:${threadId}`;

export function loadDraft(threadId: number): SavedDraft | null {
  try {
    const raw = localStorage.getItem(key(threadId));
    return raw ? (JSON.parse(raw) as SavedDraft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(threadId: number, draft: SavedDraft): void {
  try {
    localStorage.setItem(key(threadId), JSON.stringify(draft));
  } catch {
    /* storage full or blocked: the draft just isn't kept */
  }
}

export function clearDraft(threadId: number): void {
  try {
    localStorage.removeItem(key(threadId));
  } catch {
    /* ignore */
  }
}
