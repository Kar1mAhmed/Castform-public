import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/**
 * Badge: short status or metadata label.
 *
 *   <Badge variant="success">Active</Badge>
 *   <Badge variant="live" dot>On a call</Badge>
 *
 * Variants: default | secondary | outline | destructive | success | warning | info | live
 */
const badgeVariants = cva(
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        outline: 'border-border bg-transparent text-foreground',
        destructive: 'border-destructive/20 bg-destructive/10 text-destructive',
        success: 'border-success/20 bg-success/10 text-success',
        warning: 'border-warning/25 bg-warning/10 text-warning',
        info: 'border-primary/15 bg-primary-soft text-primary',
        live: 'border-accent/30 bg-accent/15 text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

const dotColors: Record<string, string> = {
  live: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
  info: 'bg-primary',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {
  /** Leading status dot in the variant color. */
  dot?: boolean;
}

function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span
          aria-hidden
          className={cn('h-1.5 w-1.5 rounded-full', dotColors[variant ?? ''] ?? 'bg-current')}
        />
      )}
      {children}
    </div>
  );
}

export { Badge, badgeVariants };
