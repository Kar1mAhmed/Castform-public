'use client';

import { Check } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import type { PlanFeatures } from '@/lib/plans';
import { cn } from '@/lib/utils';

export const RECOMMENDED_PLAN = 'assisted';

interface PlanPickerProps {
  plans: Array<[string, PlanFeatures]>;
  selected: string | null;
  onSelect: (planKey: string) => void;
}

/** Selectable plan cards, exposed as a radio group. */
export function PlanPicker({ plans, selected, onSelect }: PlanPickerProps) {
  return (
    <div role="radiogroup" aria-label="Plan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {plans.map(([key, plan]) => (
        <PlanCard key={key} plan={plan} selected={selected === key} recommended={key === RECOMMENDED_PLAN} onSelect={() => onSelect(key)} />
      ))}
    </div>
  );
}

function PlanCard({
  plan,
  selected,
  recommended,
  onSelect,
}: {
  plan: PlanFeatures;
  selected: boolean;
  recommended: boolean;
  onSelect: () => void;
}) {
  const hasTrial = plan.trialDays > 0;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'relative flex flex-col rounded-xl border bg-card p-5 text-left shadow-xs transition-[border-color,box-shadow] duration-150',
        'hover:border-foreground/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        selected && 'border-primary ring-1 ring-primary hover:border-primary',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-bold">{plan.name.replace(/ Plan$/, '')}</h3>
        <span
          aria-hidden
          className={cn(
            'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
            selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input',
          )}
        >
          {selected && <Check className="h-3 w-3" strokeWidth={3} />}
        </span>
      </div>
      {recommended && (
        <Badge variant="info" className="mt-2 w-fit">
          Includes onboarding call
        </Badge>
      )}

      <div className="mt-4">
        {hasTrial ? (
          <>
            <p className="text-3xl font-extrabold tracking-tight">$0</p>
            <p className="text-sm text-muted-foreground">
              for {plan.trialDays} days, then ${plan.price.toLocaleString('en-US')}/month
            </p>
          </>
        ) : (
          <>
            <p className="text-3xl font-extrabold tracking-tight">${plan.price.toLocaleString('en-US')}</p>
            <p className="text-sm text-muted-foreground">per month, billed today</p>
          </>
        )}
      </div>

      <ul className="mt-5 space-y-2 border-t pt-4 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            <span className="leading-snug text-muted-foreground">{feature}</span>
          </li>
        ))}
      </ul>
    </button>
  );
}
