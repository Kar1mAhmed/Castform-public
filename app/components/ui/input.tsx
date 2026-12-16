import * as React from 'react';

import { cn } from '@/lib/utils';

/** Shared control styles for Input, Textarea and SelectTrigger. */
export const controlStyles = cn(
  'w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs',
  'placeholder:text-muted-foreground/80',
  'transition-[border-color,box-shadow] duration-150',
  'hover:border-foreground/25',
  'focus-visible:outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20',
  'disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
  'aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/20',
);

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

/**
 * Text input. Mark invalid state with `aria-invalid` (Field does this for you).
 *
 *   <Input type="email" placeholder="you@company.com" aria-invalid={!!error} />
 */
const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        controlStyles,
        'flex h-10 py-2',
        'file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-semibold file:text-foreground',
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
