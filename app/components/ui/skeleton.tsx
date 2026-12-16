import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * Placeholder block shown while content loads. Size it with classes:
 *   <Skeleton className="h-4 w-40" />
 */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn(
        'relative overflow-hidden rounded-md bg-muted',
        'after:absolute after:inset-0 after:-translate-x-full after:animate-shimmer',
        'after:bg-gradient-to-r after:from-transparent after:via-foreground/[0.04] after:to-transparent',
        className,
      )}
      {...props}
    />
  );
}
