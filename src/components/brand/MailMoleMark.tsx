const SIZES = {
  sm: { icon: 'h-5 w-5', text: 'text-base' },
  md: { icon: 'h-6 w-6', text: 'text-lg' },
  lg: { icon: 'h-7 w-7', text: 'text-2xl' },
} as const;

interface MailMoleMarkProps {
  size?: keyof typeof SIZES;
  withLabel?: boolean;
  className?: string;
}

/**
 * Flat mark: an envelope whose flap is cut open like a burrow mouth, drawn in
 * one solid color, plus the wordmark in the interface face.
 */
export default function MailMoleMark({ size = 'md', withLabel = false, className = '' }: MailMoleMarkProps) {
  const s = SIZES[size];
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`${s.icon} flex-shrink-0 text-brand-600 dark:text-brand-400`}
        aria-hidden="true"
      >
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M3.5 7.5 12 13.5l8.5-6" />
        <circle cx="12" cy="16.25" r="0.9" fill="currentColor" stroke="none" />
      </svg>
      {withLabel && (
        <span className={`${s.text} font-medium text-slate-900 dark:text-slate-50`}>MailMole</span>
      )}
    </div>
  );
}
