import { useEffect } from 'react';
import type { RefObject } from 'react';

/**
 * Behaviour for a modal side panel: on open, remember what had focus, move
 * focus into the panel (the first field if it has one, else the panel itself),
 * and stop the page behind from scrolling. On close, put both back.
 */
export default function usePanelFocus(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const panel = ref.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const target =
      panel?.querySelector<HTMLElement>('input:not([disabled]), textarea:not([disabled]), [contenteditable="true"]') ??
      panel;
    // After the entrance frame so the browser doesn't scroll to a moving box.
    const id = requestAnimationFrame(() => target?.focus({ preventScroll: true }));

    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = overflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [ref]);
}
