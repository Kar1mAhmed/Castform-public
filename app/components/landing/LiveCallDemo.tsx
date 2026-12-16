'use client';

import { useEffect, useState } from 'react';
import { CalendarCheck, PhoneOutgoing } from 'lucide-react';

import { cn } from '@/lib/utils';

/**
 * Illustrative hero visual: one outbound call playing out in the Castform UI,
 * from greeting to a booked meeting. Plays once; shows the final state
 * immediately when the visitor prefers reduced motion.
 */

const transcript = [
  { speaker: 'Agent', text: 'Hi Dana, this is Ava from Brightside Dental. You’re due for a cleaning — do you have a minute to book it?' },
  { speaker: 'Dana', text: 'Oh, yes. I’ve been meaning to call you.' },
  { speaker: 'Agent', text: 'I have Thursday at 10:30 AM or Friday at 2:00 PM. Which works better?' },
  { speaker: 'Dana', text: 'Thursday morning is perfect.' },
] as const;

/** ms after mount at which each transcript line, then the booking, appears. */
const timeline = [500, 2300, 4100, 5900, 7200];
const START_SECONDS = 38;

// Deterministic bar heights so server and client render the same markup.
const bars = Array.from({ length: 36 }, (_, i) => 0.3 + 0.7 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)));

function formatDuration(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function LiveCallDemo() {
  const [step, setStep] = useState(0);
  const [seconds, setSeconds] = useState(START_SECONDS);
  const finished = step >= timeline.length;

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStep(timeline.length);
      setSeconds(START_SECONDS + 9);
      return;
    }
    const timers = timeline.map((at, i) => window.setTimeout(() => setStep(i + 1), at));
    return () => timers.forEach(window.clearTimeout);
  }, []);

  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [finished]);

  const visibleLines = Math.min(step, transcript.length);

  return (
    <div className="relative" aria-label="Example: an agent booking an appointment on a call" role="img">
      <div className="relative overflow-hidden rounded-2xl border bg-card shadow-lg">
        {/* Call header */}
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
              DW
            </span>
            <div>
              <p className="font-semibold leading-tight">Dana Whitfield</p>
              <p className="tabular whitespace-nowrap text-sm text-muted-foreground">+1 (415) 555-0142</p>
            </div>
          </div>
          <span
            className={cn(
              'tabular inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
              finished ? 'border-border text-muted-foreground' : 'border-accent/40 bg-accent/15 text-foreground',
            )}
          >
            <span
              className={cn('h-1.5 w-1.5 rounded-full', finished ? 'bg-muted-foreground' : 'animate-pulse bg-accent')}
            />
            {finished ? 'Call ended' : 'On call'} {formatDuration(seconds)}
          </span>
        </div>

        {/* Waveform */}
        <div className="flex h-14 items-center gap-[3px] border-b bg-muted/40 px-5" aria-hidden>
          <PhoneOutgoing className="mr-3 h-4 w-4 shrink-0 text-muted-foreground" />
          {bars.map((h, i) => (
            <span
              key={i}
              className={cn(
                'w-[3px] flex-1 origin-center rounded-full transition-[transform,background-color] duration-500',
                finished ? 'bg-border' : 'animate-wave bg-accent',
              )}
              style={{
                height: `${Math.round(h * 32)}px`,
                animationDelay: `${(i % 9) * 110}ms`,
                transform: finished ? 'scaleY(0.15)' : undefined,
              }}
            />
          ))}
        </div>

        {/* Transcript */}
        <ol className="min-h-[236px] space-y-3 px-5 py-4 text-sm">
          {transcript.map((line, i) => (
            <li
              key={i}
              className={cn(
                'grid grid-cols-[3.25rem_1fr] gap-3 transition-all duration-500',
                i < visibleLines ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0',
              )}
            >
              <span
                className={cn(
                  'pt-px text-xs font-semibold',
                  line.speaker === 'Agent' ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                {line.speaker}
              </span>
              <span className="leading-relaxed text-foreground">{line.text}</span>
            </li>
          ))}
        </ol>

        {/* Outcome */}
        <div
          className={cn(
            'flex items-center gap-3 border-t px-5 pb-9 pt-4 transition-colors duration-500 sm:pb-10',
            finished ? 'bg-success/[0.07]' : 'bg-transparent',
          )}
        >
          <span
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-500',
              finished ? 'bg-success text-success-foreground' : 'bg-muted text-muted-foreground',
            )}
          >
            <CalendarCheck className="h-4 w-4" />
          </span>
          <p className="text-sm">
            {finished ? (
              <>
                <span className="font-semibold">Appointment booked for Thu, 10:30 AM.</span>{' '}
                <span className="text-muted-foreground">Added to Google Calendar.</span>
              </>
            ) : (
              <span className="text-muted-foreground">Checking calendar availability…</span>
            )}
          </p>
        </div>
      </div>

      {/* Campaign context */}
      <div className="absolute -bottom-[4.5rem] left-5 hidden w-60 rounded-xl border bg-card p-4 shadow-md sm:block lg:-left-8">
        <p className="text-xs font-semibold text-muted-foreground">Campaign: Recall reminders</p>
        <p className="tabular mt-1 text-sm">
          <span className="font-bold">214</span> of 600 called
          <span className="text-muted-foreground"> / </span>
          <span className="font-bold">{finished ? 38 : 37}</span> booked
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-[36%] rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}
