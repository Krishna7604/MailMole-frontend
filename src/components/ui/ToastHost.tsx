import { useToastStore } from '../../store/useToastStore';

/** Bottom-left status toasts (undo, errors). One at a time, announced politely. */
export default function ToastHost() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <div
      className="pointer-events-none fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2 px-4"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto animate-page-in flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm shadow-lift dark:shadow-lift-dark ${
            t.tone === 'error'
              ? 'bg-red-700 text-white dark:bg-red-500 dark:text-slate-950'
              : 'bg-slate-900 text-slate-50 dark:bg-slate-100 dark:text-slate-900'
          }`}
        >
          <span>{t.message}</span>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                t.action?.run();
                dismiss(t.id);
              }}
              className="font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
