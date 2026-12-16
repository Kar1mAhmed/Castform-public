import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

import { Logo } from '@/components/ui/logo';
import { cn } from '@/lib/utils';

const tones = {
  neutral: 'bg-muted text-muted-foreground',
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success/10 text-success',
  destructive: 'bg-destructive/10 text-destructive',
} as const;

interface AuthShellProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  tone?: keyof typeof tones;
  /** Spin the icon (for in-progress states). */
  spinIcon?: boolean;
  children?: React.ReactNode;
  /** Small print under the card, e.g. a link back home. */
  footer?: React.ReactNode;
}

/**
 * Centered single-card layout for standalone account pages
 * (auth errors, password reset, email verification).
 */
export function AuthShell({
  title,
  description,
  icon: Icon,
  tone = 'primary',
  spinIcon,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="container flex h-16 items-center">
        <Link href="/" aria-label="Castform home" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-8 sm:items-center sm:pt-0">
        <div className="w-full max-w-sm">
          <div className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
            {Icon && (
              <span className={cn('mb-5 flex h-11 w-11 items-center justify-center rounded-full', tones[tone])}>
                <Icon className={cn('h-5 w-5', spinIcon && 'animate-spin')} aria-hidden />
              </span>
            )}
            <h1 className="text-xl font-bold tracking-tight">{title}</h1>
            {description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>}
            {children && <div className="mt-6">{children}</div>}
          </div>
          {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
