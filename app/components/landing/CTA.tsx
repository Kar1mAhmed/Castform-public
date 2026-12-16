import { AuthButton } from './AuthButton';

export default function CTA() {
  return (
    <section id="get-started" className="container pb-20 sm:pb-28">
      <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-14 text-primary-foreground sm:px-12 sm:py-16 dark:bg-primary-dark dark:text-white">
        <div className="relative max-w-2xl">
          <h2 className="text-display-sm sm:text-[2.5rem] sm:leading-[1.1]">Put your first agent on the phone this week.</h2>
          <p className="mt-4 text-lg leading-relaxed text-white/80">
            Create an account, build an agent and place a test call to yourself before you call a single customer.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <AuthButton mode="signup" size="lg" className="bg-white text-primary hover:bg-white/90 dark:text-primary-dark">
              Start your free trial
            </AuthButton>
            <AuthButton
              mode="login"
              size="lg"
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:border-white hover:bg-white/10"
            >
              Sign in
            </AuthButton>
          </div>
        </div>
        <Waveform />
      </div>
    </section>
  );
}

/** Decorative static waveform anchored to the right edge of the CTA band. */
function Waveform() {
  const bars = Array.from({ length: 28 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.35)));
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 right-8 hidden items-center gap-1.5 lg:flex">
      {bars.map((h, i) => (
        <span key={i} className="w-1.5 rounded-full bg-white/20" style={{ height: `${Math.round(h * 180)}px` }} />
      ))}
    </div>
  );
}
