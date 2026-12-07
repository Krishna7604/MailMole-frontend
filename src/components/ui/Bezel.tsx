import type { ReactNode } from 'react';

interface BezelProps {
  children: ReactNode;
  /** Kept for call-site compatibility; the surface is a single flat plate. */
  inset?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * A flat raised surface with a hairline edge. Children own their padding.
 */
export default function Bezel({ children, className = '' }: BezelProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-white shadow-plate ring-1 ring-slate-900/[0.08] dark:bg-slate-900 dark:shadow-plate-dark dark:ring-white/10 ${className}`}
    >
      {children}
    </div>
  );
}
