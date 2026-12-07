import SkipLink from '../../components/a11y/SkipLink';
import Reveal from '../../components/motion/Reveal';
import MagneticLink from '../../components/ui/MagneticLink';
import MailMoleMark from '../../components/brand/MailMoleMark';
import ThreadPreview from './ThreadPreview';
import CapabilityGrid from './CapabilityGrid';
import Footer from './Footer';

export default function LandingPage() {
  return (
    <div className="relative min-h-full bg-slate-50 dark:bg-slate-950">
      <SkipLink targetId="main" />

      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-8 lg:px-12">
        <MailMoleMark size="md" withLabel />
        <nav aria-label="Account" className="flex items-center gap-4">
          <MagneticLink to="/login" variant="ghost" size="sm">
            Sign in
          </MagneticLink>
          <MagneticLink to="/register" variant="primary" size="sm">
            Create account
          </MagneticLink>
        </nav>
      </header>

      <main id="main" tabIndex={-1} className="focus:outline-none">
        {/* Hero: text left, product view right */}
        <section className="mx-auto max-w-7xl px-6 pb-24 pt-16 sm:px-8 lg:px-12 lg:pb-32 lg:pt-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <Reveal>
                <h1 className="text-4xl font-medium leading-[1.08] text-slate-900 text-balance dark:text-slate-50 sm:text-5xl lg:text-6xl">
                  Gmail, Outlook and IMAP in one inbox
                </h1>
              </Reveal>

              <Reveal delay={60}>
                <p className="mt-6 max-w-[36rem] text-lg leading-7 text-slate-600 dark:text-slate-400">
                  MailMole files every account into a single thread list and keeps it current on
                  its own. AI suggests replies and summaries. Sending stays yours.
                </p>
              </Reveal>

              <Reveal delay={120}>
                <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                  <MagneticLink to="/register" variant="primary" size="lg">
                    Get started
                  </MagneticLink>
                  <MagneticLink to="/login" variant="secondary" size="lg">
                    Sign in
                  </MagneticLink>
                </div>
              </Reveal>
            </div>

            <Reveal delay={100} className="lg:col-span-7">
              <ThreadPreview />
            </Reveal>
          </div>
        </section>

        {/* Capabilities */}
        <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 lg:px-12 lg:py-28" aria-labelledby="capabilities-heading">
          <Reveal>
            <h2
              id="capabilities-heading"
              className="max-w-[24ch] text-3xl font-medium leading-[1.15] text-slate-900 text-balance dark:text-slate-50 sm:text-4xl"
            >
              What MailMole does
            </h2>
          </Reveal>

          <div className="mt-12">
            <Reveal>
              <CapabilityGrid />
            </Reveal>
          </div>
        </section>

        {/* Closing: left-aligned band */}
        <section className="mx-auto max-w-7xl px-6 pb-24 sm:px-8 lg:px-12 lg:pb-32">
          <Reveal>
            <div className="grid grid-cols-1 gap-8 border-t border-slate-900/[0.08] pt-12 dark:border-white/10 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">Free while in beta</p>
                <h2 className="mt-3 text-3xl font-medium leading-[1.15] text-slate-900 text-balance dark:text-slate-50 sm:text-4xl">
                  Point it at your first account
                </h2>
              </div>
              <div className="lg:col-span-7">
                <p className="max-w-[40rem] text-lg leading-7 text-slate-600 dark:text-slate-400">
                  OAuth only. MailMole never sees your password. You can disconnect an account and
                  revoke access from the provider at any time.
                </p>
                <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                  <MagneticLink to="/register" variant="primary" size="lg">
                    Create your account
                  </MagneticLink>
                  <MagneticLink to="/login" variant="secondary" size="lg">
                    Sign in
                  </MagneticLink>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <Footer />
    </div>
  );
}
