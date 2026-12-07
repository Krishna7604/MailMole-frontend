import { tagStyle, useTags } from '../../lib/api/tags';

interface TagFilterBarProps {
  /** Selected tag name, or null for all mail. */
  value: string | null;
  onChange: (tag: string | null) => void;
}

/** One row of tag pills under the search bar: pick one to see only mail with that tag. */
export default function TagFilterBar({ value, onChange }: TagFilterBarProps) {
  const { data: tags, isLoading } = useTags();

  if (isLoading) {
    return (
      <div className="mt-2 flex gap-1.5" aria-hidden="true">
        {['w-10', 'w-16', 'w-14', 'w-20', 'w-12'].map((w, i) => (
          <span key={i} className={`skeleton-shimmer h-7 rounded-full ${w}`} />
        ))}
      </div>
    );
  }
  if (!tags?.length) return null;

  const pill = (active: boolean) =>
    `flex h-7 flex-shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium ring-1 ring-inset transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
      active
        ? 'bg-slate-900 text-white ring-slate-900 dark:bg-slate-50 dark:text-slate-900 dark:ring-slate-50'
        : 'bg-white text-slate-700 ring-slate-900/[0.1] hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-white/15 dark:hover:bg-slate-800'
    }`;

  return (
    <div
      role="group"
      aria-label="Filter by tag"
      className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [mask-image:linear-gradient(to_right,black_92%,transparent)] [scrollbar-width:none]"
    >
      <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={pill(value === null)}>
        All tags
      </button>
      {tags.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={value === t.name}
          onClick={() => onChange(value === t.name ? null : t.name)}
          title={`${t.count} mail${t.count === 1 ? '' : 's'} tagged ${t.name}`}
          className={pill(value === t.name)}
        >
          <span className={`h-2 w-2 rounded-full ${tagStyle(t.color).dot}`} aria-hidden="true" />
          {t.name}
          <span className={`font-tabular ${value === t.name ? 'opacity-70' : 'text-slate-400 dark:text-slate-500'}`}>{t.count}</span>
        </button>
      ))}
    </div>
  );
}
