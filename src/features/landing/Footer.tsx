export default function Footer() {
  return (
    <footer className="border-t border-slate-900/[0.08] dark:border-white/10">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          MailMole reads your mail. It never sends or deletes anything without you.
        </p>
        <nav aria-label="Legal" className="flex items-center gap-6">
          <a
            href="/privacy"
            className="text-sm text-slate-500 underline-offset-4 transition-colors duration-150 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-50"
          >
            Privacy
          </a>
          <a
            href="/terms"
            className="text-sm text-slate-500 underline-offset-4 transition-colors duration-150 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-50"
          >
            Terms
          </a>
        </nav>
      </div>
    </footer>
  );
}
