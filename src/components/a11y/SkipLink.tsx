import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SkipLinkProps {
  /** Id of the landmark the link jumps to. */
  targetId: string;
}

/**
 * First tab stop on every page. Off-screen until focused, then it snaps to
 * the top-left — keyboard users otherwise have to traverse the whole nav on
 * every route change.
 *
 * Only rendered on auth/landing surfaces: the app shell has its own sidebar
 * nav and a persistent skip link there would fight the layout.
 */
export default function SkipLink({ targetId }: SkipLinkProps) {
  const location = useLocation();

  // React Router doesn't move focus on navigation (by design — it keeps it on
  // the trigger so the change isn't jarring). For a skip link that means the
  // target won't be focused after a client-side route change, so nudge it.
  useEffect(() => {
    if (location.hash !== `#${targetId}`) return;
    const target = document.getElementById(targetId);
    target?.focus();
  }, [location.hash, location.pathname, targetId]);

  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-brand-600 focus:px-5 focus:py-2.5 focus:text-sm focus:font-medium focus:text-white focus:shadow-lift focus:outline-none"
    >
      Skip to main content
    </a>
  );
}
