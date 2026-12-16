'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';
import { Label } from './label';

export interface FieldProps {
  /** Visible label text. */
  label: React.ReactNode;
  /** Help text shown under the control when there is no error. */
  hint?: React.ReactNode;
  /** Error message; marks the control `aria-invalid` and links it via aria-describedby. */
  error?: React.ReactNode;
  required?: boolean;
  /** Optional element shown at the right of the label row (e.g. "Forgot password?"). */
  labelAction?: React.ReactNode;
  className?: string;
  /** Exactly one form control (Input, Textarea, SelectTrigger...). */
  children: React.ReactElement<Record<string, unknown>>;
}

/**
 * Label + control + hint/error, wired up for accessibility.
 *
 *   <Field label="Email" error={errors.email} required>
 *     <Input type="email" value={email} onChange={...} />
 *   </Field>
 */
export function Field({ label, hint, error, required, labelAction, className, children }: FieldProps) {
  const generatedId = React.useId();
  const childId = children.props.id as string | undefined;
  const id = childId ?? generatedId;
  const messageId = `${id}-message`;
  const message = error || hint;

  const control = React.cloneElement(children, {
    id,
    required: (children.props.required as boolean | undefined) ?? required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': message ? messageId : undefined,
  });

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
        {labelAction}
      </div>
      {control}
      {message && (
        <p
          id={messageId}
          role={error ? 'alert' : undefined}
          className={cn('text-xs leading-snug', error ? 'font-medium text-destructive' : 'text-muted-foreground')}
        >
          {message}
        </p>
      )}
    </div>
  );
}
