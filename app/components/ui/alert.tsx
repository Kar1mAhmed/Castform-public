import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

const alertVariants = cva('flex gap-3 rounded-lg border p-4 text-sm leading-relaxed', {
  variants: {
    variant: {
      info: 'border-primary/15 bg-primary-soft text-foreground [&_[data-alert-icon]]:text-primary',
      success: 'border-success/25 bg-success/[0.07] text-foreground [&_[data-alert-icon]]:text-success',
      warning: 'border-warning/30 bg-warning/[0.08] text-foreground [&_[data-alert-icon]]:text-warning',
      destructive:
        'border-destructive/25 bg-destructive/[0.07] text-foreground [&_[data-alert-icon]]:text-destructive',
      neutral: 'bg-muted/60 text-foreground [&_[data-alert-icon]]:text-muted-foreground',
    },
  },
  defaultVariants: { variant: 'info' },
});

const icons: Record<string, LucideIcon> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  destructive: AlertCircle,
  neutral: Info,
};

export interface AlertProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>,
    VariantProps<typeof alertVariants> {
  title?: React.ReactNode;
  /** Override the variant icon, or pass `null` for none. */
  icon?: LucideIcon | null;
}

/**
 * Inline message for errors, warnings and notices.
 *
 *   <Alert variant="destructive" title="Payment failed">Your card was declined.</Alert>
 */
export function Alert({ variant, title, icon, className, children, ...props }: AlertProps) {
  const Icon = icon === null ? null : (icon ?? icons[variant ?? 'info']);
  return (
    <div
      role={variant === 'destructive' ? 'alert' : 'status'}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {Icon && <Icon data-alert-icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />}
      <div className="min-w-0 space-y-1">
        {title && <p className="font-semibold leading-snug">{title}</p>}
        {children && <div className="text-muted-foreground">{children}</div>}
      </div>
    </div>
  );
}

export { alertVariants };
