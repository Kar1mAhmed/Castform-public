'use client';

import { forwardRef, useState } from 'react';
import { addDays, format } from 'date-fns';
import { CreditCard, Lock } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { PlanFeatures } from '@/lib/plans';

interface CheckoutPanelProps {
  plan: PlanFeatures;
  error: string;
  processing: boolean;
  onSubmit: (cardholderName: string) => void;
}

/** Billing summary and payment details for the selected plan. */
export const CheckoutPanel = forwardRef<HTMLElement, CheckoutPanelProps>(function CheckoutPanel(
  { plan, error, processing, onSubmit },
  ref,
) {
  const [cardholderName, setCardholderName] = useState('');
  const [nameError, setNameError] = useState('');
  const hasTrial = plan.trialDays > 0;
  const firstChargeDate = format(addDays(new Date(), plan.trialDays), 'MMM d, yyyy');
  const price = `$${plan.price.toLocaleString('en-US')}`;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!cardholderName.trim()) {
      setNameError('Enter the name shown on the card.');
      return;
    }
    onSubmit(cardholderName.trim());
  };

  return (
    <section
      ref={ref}
      aria-labelledby="checkout-heading"
      className="scroll-mt-6 rounded-xl border bg-card shadow-sm"
    >
      <div className="grid gap-0 lg:grid-cols-[1fr_minmax(0,22rem)]">
        <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8" noValidate>
          <div>
            <h2 id="checkout-heading" className="text-lg font-bold">
              Payment details
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasTrial ? 'You won’t be charged until your trial ends.' : 'Your first month is charged today.'}
            </p>
          </div>

          {error && <Alert variant="destructive" title="We couldn’t start your subscription">{error}</Alert>}

          <div className="flex items-center gap-3 rounded-lg border bg-muted/50 p-4">
            <CreditCard className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <div className="text-sm">
              <p className="font-semibold">Visa test card ending in 4242</p>
              <p className="text-muted-foreground">Sandbox mode: no real card is charged.</p>
            </div>
          </div>

          <Field label="Cardholder name" error={nameError} required>
            <Input
              autoComplete="cc-name"
              value={cardholderName}
              onChange={(e) => {
                setCardholderName(e.target.value);
                setNameError('');
              }}
            />
          </Field>

          <Button type="submit" size="lg" className="w-full" loading={processing}>
            {hasTrial ? `Start ${plan.trialDays}-day free trial` : `Subscribe for ${price}/month`}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3 w-3" aria-hidden />
            Payments are processed by Stripe. Cancel anytime from your dashboard.
          </p>
        </form>

        <aside className="border-t bg-muted/40 p-6 sm:p-8 lg:rounded-r-xl lg:border-l lg:border-t-0">
          <h3 className="text-sm font-semibold">Summary</h3>
          <dl className="mt-4 space-y-3 text-sm">
            <SummaryRow label="Plan" value={plan.name} />
            <SummaryRow label="Due today" value={hasTrial ? '$0.00' : `${price}.00`} strong />
            <SummaryRow label="Free trial" value={hasTrial ? `${plan.trialDays} days` : 'None'} />
            <SummaryRow label={hasTrial ? 'First charge' : 'Renews'} value={hasTrial ? firstChargeDate : 'Monthly'} />
            <SummaryRow label="Then" value={`${price} / month`} />
          </dl>
          <p className="mt-6 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
            Call usage is billed separately. If usage passes $25 in a month it is charged right away, even during
            the trial.
          </p>
        </aside>
      </div>
    </section>
  );
});

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={strong ? 'font-bold' : 'font-medium'}>{value}</dd>
    </div>
  );
}
