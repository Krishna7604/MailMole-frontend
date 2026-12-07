import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ArrowRightIcon } from '@phosphor-icons/react';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface MagneticLinkProps {
  to: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  /** Trailing arrow glyph. Off by default. */
  withArrow?: boolean;
  className?: string;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-700 dark:bg-brand-400 dark:text-slate-950 dark:hover:bg-brand-300',
  secondary:
    'bg-white text-slate-900 ring-1 ring-slate-900/[0.12] hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-50 dark:ring-white/[0.12] dark:hover:bg-[#343432]',
  ghost: 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 gap-2 px-3 text-sm',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-12 gap-2 px-5 text-base',
};

/**
 * Link styled as a button. Color and surface change on hover, a tiny scale
 * down on press, nothing else moves.
 */
export default function MagneticLink({
  to,
  children,
  variant = 'primary',
  size = 'md',
  withArrow = false,
  className = '',
}: MagneticLinkProps) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
    >
      <span>{children}</span>
      {withArrow && <ArrowRightIcon weight="regular" className="h-4 w-4" aria-hidden="true" />}
    </Link>
  );
}
