import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' } as const;

export interface SpinnerProps {
  size?: keyof typeof sizes;
  /** Accessible label; pass `null` when the spinner sits next to visible text. */
  label?: string | null;
  className?: string;
}

export function Spinner({ size = 'md', label = 'Loading', className }: SpinnerProps) {
  return (
    <Loader2
      className={cn('animate-spin text-gray-400 dark:text-gray-500', sizes[size], className)}
      role={label ? 'status' : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
    />
  );
}

