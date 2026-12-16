'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Mail } from 'lucide-react';
import { toast } from 'sonner';

import { Skeleton } from '@/components/ui/skeleton';
import { getPlanFeatures, SUBSCRIPTION_PLANS } from '@/lib/plans';
import { CheckoutPanel } from './_components/CheckoutPanel';
import { OnboardingHeader } from './_components/OnboardingHeader';
import { PlanPicker } from './_components/PlanPicker';
import { TeamInvitations } from './_components/TeamInvitations';
import type { PendingInvitation } from './_components/types';

const plans = Object.entries(SUBSCRIPTION_PLANS);
const REDIRECT_DELAY_MS = 1200;
const NETWORK_ERROR = 'Couldn’t reach the server. Check your connection and try again.';

function goToDashboard() {
  setTimeout(() => window.location.assign('/dashboard'), REDIRECT_DELAY_MS);
}

export default function OnboardingBillingPage() {
  const { data: session, status } = useSession();
  const email = session?.user?.email;
  const firstName = session?.user?.name?.split(' ')[0];

  const [invitations, setInvitations] = useState<PendingInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const checkoutRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!email) {
      // Nothing to look up without a signed-in email; don't leave the skeleton up.
      if (status !== 'loading') setLoading(false);
      return;
    }
    (async () => {
      try {
        const response = await fetch('/api/team/pending-invitations');
        if (response.ok) {
          const data = (await response.json()) as { pendingInvitations: PendingInvitation[] };
          setInvitations(data.pendingInvitations || []);
        }
      } catch {
        // Invitations are optional; the plan picker still works without them.
      } finally {
        setLoading(false);
      }
    })();
  }, [email, status]);

  const selectPlan = (planKey: string) => {
    setSelectedPlan(planKey);
    setCheckoutError('');
    requestAnimationFrame(() => checkoutRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const acceptInvitation = async (invitationId: string) => {
    try {
      const response = await fetch('/api/team/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitationId }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        toast.error(data.error || 'Couldn’t join the team. Try again.');
        return;
      }
      const result = (await response.json()) as { ownerId?: string; message?: string };
      if (result.ownerId) localStorage.setItem('activeContext', `team:${result.ownerId}`);
      toast.success(result.message || 'You joined the team.');
      goToDashboard();
    } catch {
      toast.error(NETWORK_ERROR);
    }
  };

  const declineInvitation = async (invitationId: string) => {
    try {
      const response = await fetch('/api/team/refuse', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitationId }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        toast.error(data.error || 'Couldn’t decline the invitation. Try again.');
        return;
      }
      setInvitations((current) => current.filter((invitation) => invitation.id !== invitationId));
      toast.success('Invitation declined.');
    } catch {
      toast.error(NETWORK_ERROR);
    }
  };

  const startSubscription = async (cardholderName: string) => {
    if (!selectedPlan) return;
    setProcessing(true);
    setCheckoutError('');
    try {
      const response = await fetch('/api/billing/setup-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planKey: selectedPlan,
          cardholderName,
          paymentMethodId: 'pm_card_visa', // Stripe test payment method (sandbox)
        }),
      });
      const data = (await response.json()) as { error?: string; success?: boolean; message?: string };
      if (response.ok && data.success) {
        toast.success(data.message || 'Your subscription is active.');
        goToDashboard();
        return;
      }
      setCheckoutError(data.error || 'Try again, or pick a different plan.');
      setProcessing(false);
    } catch {
      setCheckoutError(NETWORK_ERROR);
      setProcessing(false);
    }
  };

  const plan = selectedPlan ? getPlanFeatures(selectedPlan) : null;

  return (
    <div className="min-h-dvh bg-background">
      <OnboardingHeader />
      <main className="container space-y-10 py-10 sm:py-14">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {firstName ? `Welcome to Castform, ${firstName}.` : 'Welcome to Castform.'}
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
            Join your team’s account, or choose a plan to set up your own.
          </p>
        </div>

        {loading ? (
          <Skeleton className="h-36 w-full rounded-xl" />
        ) : invitations.length > 0 ? (
          <TeamInvitations
            invitations={invitations}
            onAccept={acceptInvitation}
            onDecline={declineInvitation}
            disabled={processing}
          />
        ) : (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              Joining an existing team? Ask the owner to invite{' '}
              <span className="font-semibold text-foreground">{email ?? 'your email address'}</span>, then reload
              this page.
            </span>
          </p>
        )}

        <section aria-labelledby="plans-heading" className="space-y-5">
          <div>
            <h2 id="plans-heading" className="text-xl font-bold">
              Choose a plan
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Essential and Assisted start with a 30-day free trial. Cancel anytime.
            </p>
          </div>
          <PlanPicker plans={plans} selected={selectedPlan} onSelect={selectPlan} />
        </section>

        {plan && (
          <CheckoutPanel
            key={selectedPlan}
            ref={checkoutRef}
            plan={plan}
            error={checkoutError}
            processing={processing}
            onSubmit={startSubscription}
          />
        )}
      </main>
    </div>
  );
}
