import { useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

/**
 * Quiet route fade — remounts on pathname change so the new screen fades in
 * (150ms opacity only, see .animate-page-in). No slide: sliding every page
 * is the generic-AI tell the design system avoids; motion here just says
 * "you're somewhere new". Dead under prefers-reduced-motion.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  return (
    <div key={location.pathname} className="animate-page-in h-full">
      {children}
    </div>
  );
}
