import * as React from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Primary next step, usually a Button. */
  action?: React.ReactNode;
  /** `compact` for use inside cards and tables. */
  size?: 'default' | 'compact';
}

/**
 * Shown when a list has no items. Say what will appear here and how to add the first one.
 *
 *   <EmptyState
 *     icon={Users}
 *     title="No agents yet"
 *     description="Create an agent to start making and answering calls."
 *     action={<Button onClick={openCreate}>Create agent</Button>}
 *   />
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  size = 'default',
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed text-center',
        size === 'default' ? 'gap-3 px-6 py-14' : 'gap-2 px-4 py-8',
        className,
      )}
      {...props}
    >
      {Icon && (
        <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      )}
      <h3 className={cn('font-bold tracking-tight', size === 'default' ? 'text-base' : 'text-sm')}>{title}</h3>
      {description && <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>}
      {action && <div className="mt-2 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}
