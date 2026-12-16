import * as React from 'react';
import { controlStyles } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/**
 * Native `<select>` styled like the shared Input. Use it for long or dynamic
 * option lists inside forms; for short fixed lists prefer the shared Select.
 */
export const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select ref={ref} className={cn(controlStyles, 'h-10 py-2', className)} {...props} />
));
NativeSelect.displayName = 'NativeSelect';

/** Titled group of fields inside a form. */
export function FormSection({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className={cn('rounded-lg border bg-muted/40 p-5', className)}>
      <legend className="px-1 text-sm font-semibold text-primary">{title}</legend>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}
