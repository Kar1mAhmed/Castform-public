import * as React from 'react';

import { cn } from '@/lib/utils';
import { controlStyles } from './input';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

/** Multi-line text input, styled like Input. Grows vertically only. */
const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(controlStyles, 'flex min-h-[96px] resize-y py-2.5 leading-relaxed', className)}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export { Textarea };
