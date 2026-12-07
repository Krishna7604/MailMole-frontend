import { useEffect, useId, useRef, useState } from 'react';
import { XIcon } from '@phosphor-icons/react';
import { useContacts } from '../../../lib/api/contacts';
import { isValidEmail, splitAddresses } from '../../../lib/replyDraft';

interface RecipientInputProps {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  autoFocus?: boolean;
  placeholder?: string;
}

/**
 * Recipient field: addresses become chips on Enter, comma, semicolon, space,
 * Tab or blur (and on paste, even a whole list). Backspace on an empty field
 * removes the last chip. Invalid addresses stay visible, in red, so they are
 * fixed rather than silently dropped. Suggests from the address book.
 */
export default function RecipientInput({ label, values, onChange, autoFocus, placeholder }: RecipientInputProps) {
  const [text, setText] = useState('');
  const [debounced, setDebounced] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(text.trim()), 200);
    return () => window.clearTimeout(t);
  }, [text]);

  const { data: contacts = [] } = useContacts(debounced.length >= 2 ? debounced : '__none__');
  const suggestions =
    focused && debounced.length >= 2
      ? contacts.filter((c) => !values.includes(c.email.toLowerCase())).slice(0, 5)
      : [];

  const commit = (raw: string) => {
    const added = splitAddresses(raw);
    if (added.length === 0) return;
    onChange([...new Set([...values, ...added])]);
    setText('');
  };

  return (
    <div
      className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"
      onClick={() => inputRef.current?.focus()}
    >
      {values.map((v) => {
        const ok = isValidEmail(v);
        return (
          <span
            key={v}
            className={`inline-flex max-w-full items-center gap-1 rounded-full py-0.5 pl-2.5 pr-1 text-xs ${
              ok
                ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                : 'bg-red-50 text-red-800 ring-1 ring-inset ring-red-600/20 dark:bg-red-500/10 dark:text-red-300'
            }`}
            title={ok ? v : `${v} isn’t a valid email address`}
          >
            <span className="truncate">{v}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(values.filter((x) => x !== v));
              }}
              aria-label={`Remove ${v}`}
              className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
            >
              <XIcon weight="regular" className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        );
      })}
      <div className="relative min-w-[8rem] flex-1">
        <input
          ref={inputRef}
          value={text}
          autoFocus={autoFocus}
          aria-label={label}
          placeholder={values.length === 0 ? placeholder : undefined}
          autoComplete="off"
          aria-controls={suggestions.length ? listId : undefined}
          aria-expanded={suggestions.length > 0}
          onChange={(e) => {
            const v = e.target.value;
            // A typed separator commits what came before it.
            if (/[,;\s]$/.test(v) && v.trim()) commit(v);
            else setText(v);
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text');
            if (/[,;\s\n]/.test(pasted.trim())) {
              e.preventDefault();
              commit(`${text} ${pasted}`.replace(/\s+(?=[^<>]*(?:<|$))/g, ' '));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && text.trim()) {
              e.preventDefault();
              e.stopPropagation(); // ⌘/Ctrl+Enter still sends; plain Enter only adds the chip
              commit(text);
            } else if (e.key === 'Tab' && text.trim()) {
              commit(text);
            } else if (e.key === 'Backspace' && !text && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            if (text.trim()) commit(text);
          }}
          className="h-7 w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
        {suggestions.length > 0 && (
          <ul
            id={listId}
            role="listbox"
            aria-label={`${label} suggestions`}
            className="absolute left-0 top-full z-30 mt-1 w-72 max-w-[80vw] rounded-xl border border-slate-900/[0.08] bg-white p-1 shadow-lift dark:border-white/10 dark:bg-slate-900 dark:shadow-lift-dark"
          >
            {suggestions.map((c) => (
              <li key={c.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  // mousedown so the pick lands before the input's blur commits the half-typed text
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commit(c.email);
                  }}
                  className="flex w-full flex-col rounded-lg px-3 py-1.5 text-left hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-slate-800"
                >
                  <span className="truncate text-sm text-slate-900 dark:text-slate-100">{c.name || c.email}</span>
                  {c.name && <span className="truncate text-xs text-slate-500 dark:text-slate-400">{c.email}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
