import { tagStyle } from '../../lib/api/tags';

interface TagChipProps {
  name: string;
  color?: string;
  size?: 'sm' | 'md';
  className?: string;
}

/** One tag as a tinted pill with a color dot. Color comes from the user's tag list (slate if unknown). */
export default function TagChip({ name, color, size = 'sm', className = '' }: TagChipProps) {
  const s = tagStyle(color);
  return (
    <span
      className={`inline-flex max-w-[10rem] items-center gap-1 whitespace-nowrap rounded-full ring-1 ring-inset ${s.chip} ${
        size === 'sm' ? 'h-5 px-2 text-[11px] font-medium' : 'h-6 px-2.5 text-xs font-medium'
      } ${className}`}
    >
      <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${s.dot}`} aria-hidden="true" />
      <span className="truncate">{name}</span>
    </span>
  );
}

/** Pill-shaped placeholders the size of tags, shown while the AI picks a thread's tags. */
export function TagSkeleton({ count = 2, size = 'sm' }: { count?: number; size?: 'sm' | 'md' }) {
  const widths = ['w-14', 'w-10', 'w-12'];
  return (
    <span className="inline-flex items-center gap-1" role="status" aria-label="Adding tags">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`skeleton-shimmer inline-block rounded-full ${size === 'sm' ? 'h-5' : 'h-6'} ${widths[i % widths.length]}`} aria-hidden="true" />
      ))}
    </span>
  );
}
