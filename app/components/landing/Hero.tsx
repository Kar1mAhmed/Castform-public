import { AuthButton } from './AuthButton';
import LiveCallDemo from './LiveCallDemo';

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="container grid items-center gap-14 pb-24 pt-14 sm:pb-32 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-32 lg:pt-24">
        <div className="max-w-xl">
          <h1 className="text-[2.5rem] font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-display-md lg:text-display-lg">
            Voice agents that call your leads and book the meeting.
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">
            Write a script, choose a voice and hand Castform a contact list. Your agent places the calls, answers
            your business number, and puts booked meetings straight into Google Calendar.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <AuthButton mode="signup" size="lg">
              Start your 30-day free trial
            </AuthButton>
            <AuthButton mode="login" size="lg" variant="outline">
              Sign in
            </AuthButton>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Free for 30 days on the Essential and Assisted plans. Cancel from your dashboard.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[34rem] lg:mx-0">
          <LiveCallDemo />
        </div>
      </div>
    </section>
  );
}
