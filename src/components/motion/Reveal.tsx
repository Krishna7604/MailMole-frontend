import { useEffect, useRef, useState } from 'react';
import type { ElementType, ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  /** Stagger in ms. Applied as an animation-delay so the cascade is pure
   *  compositor work. */
  delay?: number;
  className?: string;
  as?: ElementType;
  /** Kept for call-site compatibility; cards use the same entrance. */
  card?: boolean;
}

/**
 * Fades in and rises 8px once, when they first scroll into view.
 *
 * IntersectionObserver rather than a scroll listener — a scroll listener
 * would run a callback on every frame and force a layout read each time,
 * which is what kills scroll performance on long pages.
 *
 * Elements are visible by default; `.reveal` only hides once
 * `usePointerGlow`-style JS bootstrapping adds `js-reveal` to <html>, which
 * this component does on mount. That ordering is deliberate: if JS is slow
 * or broken, content must never be stranded at opacity: 0.
 */
export default function Reveal({
  children,
  delay = 0,
  className = '',
  as: Tag = 'div',
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // Opt the document into hidden-until-revealed only now that the observer
    // is live and able to undo it. See the .js-reveal note in index.css.
    document.documentElement.classList.add('js-reveal');

    // Already on screen (above the fold, or a short panel) — no need to
    // wait for a scroll event that may never come.
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      // rootMargin: start the reveal slightly before the element's edge
      // reaches the viewport, so it finishes as it comes into view.
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const state = shown ? 'reveal-in' : 'reveal';

  return (
    <Tag
      ref={ref}
      className={`${state} ${className}`}
      style={shown && delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}