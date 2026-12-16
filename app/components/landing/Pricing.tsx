import { Check } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { SUBSCRIPTION_PLANS } from '@/lib/plans';
import { cn } from '@/lib/utils';
import { AuthButton } from './AuthButton';

/** Plan shown with emphasis: the cheapest plan that includes onboarding help. */
const HIGHLIGHTED_PLAN = 'assisted';

export default function Pricing() {
  const plans = Object.entries(SUBSCRIPTION_PLANS);

  return (
    <section id="pricing" className="scroll-mt-20 border-t py-20 sm:py-28">
      <div className="container">
        <div className="max-w-2xl">
          <h2 className="text-display-sm sm:text-[2.5rem] sm:leading-[1.1]">Plans that grow with how much help you want.</h2>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            Every plan includes unlimited agents and phone number connections. Higher plans add hands-on setup and
            support from our team.
          </p>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map(([key, plan]) => {
            const highlighted = key === HIGHLIGHTED_PLAN;
            const [firstFeature, ...restFeatures] = plan.features;
            const inherits = firstFeature.startsWith('Everything in');
            return (
              <article
                key={key}
                className={cn(
                  'flex flex-col rounded-2xl border bg-card p-6',
                  highlighted && 'border-primary shadow-md ring-1 ring-primary',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">{plan.name.replace(/ Plan$/, '')}</h3>
                  {plan.trialDays > 0 && <Badge variant="info">{plan.trialDays}-day free trial</Badge>}
                </div>
                <p className="mt-4">
                  <span className="text-4xl font-extrabold tracking-tight">${plan.price.toLocaleString('en-US')}</span>
                  <span className="text-muted-foreground"> / month</span>
                </p>
                <AuthButton
                  mode="signup"
                  variant={highlighted ? 'default' : 'outline'}
                  className="mt-6 w-full"
                >
                  {plan.trialDays > 0 ? 'Start free trial' : 'Get started'}
                </AuthButton>
                {inherits && <p className="mt-6 text-sm font-semibold">{firstFeature.replace(/ Plan$/, '')}, plus:</p>}
                <ul className={cn('space-y-3 text-sm', inherits ? 'mt-3' : 'mt-6')}>
                  {(inherits ? restFeatures : plan.features).map((feature) => (
                    <li key={feature} className="flex gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                      <span className="leading-snug text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Prices in USD. Call minutes are billed by usage on top of your plan.
        </p>
      </div>
    </section>
  );
}
