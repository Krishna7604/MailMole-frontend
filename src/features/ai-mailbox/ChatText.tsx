import type { ReactNode } from 'react';

// The assistant answers in light markdown: paragraphs, "1." / "-" lists, **bold** and `code`.
// Rendered as React elements (never as HTML), so nothing in an answer can inject markup.

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      out.push(<strong key={`${key}-${i++}`} className="font-semibold text-slate-900 dark:text-slate-50">{m[1]}</strong>);
    } else {
      out.push(<code key={`${key}-${i++}`} className="rounded bg-slate-100 px-1 py-0.5 text-[0.85em] dark:bg-slate-800">{m[2]}</code>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block = { kind: 'p'; lines: string[] } | { kind: 'ol' | 'ul'; items: string[] };

function blocks(text: string): Block[] {
  const out: Block[] = [];
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd();
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const ul = /^\s*[-*•]\s+(.*)$/.exec(line);
    const prev = out[out.length - 1];
    if (ol || ul) {
      const kind = ol ? 'ol' : 'ul';
      const item = (ol ?? ul)![1];
      if (prev && prev.kind === kind) prev.items.push(item);
      else out.push({ kind, items: [item] });
    } else if (!line.trim()) {
      if (prev && prev.kind === 'p' && prev.lines.length) out.push({ kind: 'p', lines: [] });
    } else if (prev && prev.kind === 'p') {
      prev.lines.push(line);
    } else {
      out.push({ kind: 'p', lines: [line] });
    }
  }
  return out.filter((b) => (b.kind === 'p' ? b.lines.length > 0 : b.items.length > 0));
}

export default function ChatText({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`space-y-2 text-sm leading-relaxed text-slate-800 dark:text-slate-100 ${className}`}>
      {blocks(text).map((b, bi) =>
        b.kind === 'p' ? (
          <p key={bi}>
            {b.lines.map((l, li) => (
              <span key={li}>
                {li > 0 && <br />}
                {inline(l, `${bi}-${li}`)}
              </span>
            ))}
          </p>
        ) : b.kind === 'ol' ? (
          <ol key={bi} className="list-decimal space-y-1 pl-5 marker:text-slate-400">
            {b.items.map((it, ii) => <li key={ii}>{inline(it, `${bi}-${ii}`)}</li>)}
          </ol>
        ) : (
          <ul key={bi} className="list-disc space-y-1 pl-5 marker:text-slate-400">
            {b.items.map((it, ii) => <li key={ii}>{inline(it, `${bi}-${ii}`)}</li>)}
          </ul>
        ),
      )}
    </div>
  );
}
