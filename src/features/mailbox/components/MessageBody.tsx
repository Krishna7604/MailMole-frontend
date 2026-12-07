import { useCallback, useEffect, useRef, useState } from 'react';

// HTML mail is untrusted: render it in a script-less sandboxed iframe, on a white
// "paper" card (senders style for white). Plain text gets a tinted, theme-aware card.
const FRAME_CSS = `
html,body{margin:0;padding:0;background:#fff;color:#1e293b;overflow:hidden;}
body{padding:16px 18px;font:14px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
  overflow-wrap:anywhere;word-break:break-word;}
img{max-width:100%;height:auto;}
table{max-width:100%;}
a{color:#2563eb;}
blockquote{margin:8px 0;padding-left:12px;border-left:3px solid #cbd5e1;color:#475569;}
pre{white-space:pre-wrap;}
`;

function HtmlFrame({ html }: { html: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(120);

  const measure = useCallback(() => {
    const doc = ref.current?.contentDocument;
    if (!doc?.body) return;
    const next = Math.max(40, Math.ceil(doc.body.getBoundingClientRect().height));
    // Next frame, and only on change: resizing inside the observer callback is what
    // triggers "ResizeObserver loop completed with undelivered notifications".
    requestAnimationFrame(() => setHeight((h) => (Math.abs(h - next) > 1 ? next : h)));
  }, []);

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    const onLoad = () => {
      measure();
      const doc = frame.contentDocument;
      if (doc?.body) {
        observer?.disconnect();
        observer = new ResizeObserver(measure);
        observer.observe(doc.body);
      }
    };
    let observer: ResizeObserver | undefined;
    frame.addEventListener('load', onLoad);
    window.addEventListener('resize', measure);
    return () => {
      frame.removeEventListener('load', onLoad);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, html]);

  const doc = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>${FRAME_CSS}</style></head><body>${html}</body></html>`;

  return (
    <iframe
      ref={ref}
      title="Message content"
      sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin"
      referrerPolicy="no-referrer"
      scrolling="no"
      srcDoc={doc}
      style={{ height }}
      className="block w-full border-0"
    />
  );
}

export default function MessageBody({ html, text }: { html?: string | null; text: string }) {
  if (html && html.trim()) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-900/[0.08] bg-white dark:border-white/10">
        <HtmlFrame html={html} />
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-slate-900/[0.06] bg-slate-50 px-4 py-3.5 text-[14px] leading-relaxed text-slate-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100">
      <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{text}</p>
    </div>
  );
}
