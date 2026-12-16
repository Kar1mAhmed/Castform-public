import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const sizes = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-6 w-6', xl: 'h-8 w-8' } as const;

export interface SpinnerProps extends React.SVGAttributes<SVGSVGElement> {
  size?: keyof typeof sizes;
  /** Accessible label. Pass `null` when the spinner sits next to visible text. */
  label?: string | null;
}

/** Indeterminate loading indicator. Inherits the current text color. */
export function Spinner({ size = 'md', label = 'Loading', className, ...props }: SpinnerProps) {
  return (
    <Loader2
      role={label ? 'status' : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
      className={cn('shrink-0 animate-spin', sizes[size], className)}
      {...props}
    />
  );
}
