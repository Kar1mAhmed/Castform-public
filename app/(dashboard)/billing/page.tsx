'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import BillingDashboard from '@/components/billing/BillingDashboard';
import { useActiveContext } from '@/components/providers/ContextProvider';
import { PageHeader } from '@/components/ui';
import { LoadingBlock } from '@/features/shared/ui';

const header = (
  <PageHeader
    title="Billing & Usage"
    description="Manage your subscription and monitor your usage"
  />
);

export default function BillingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { activeContext, isLoading } = useActiveContext();

  useEffect(() => {
    if (!isLoading && activeContext !== 'personal') {
      toast.error('Billing is only available for personal accounts');
      router.replace('/dashboard');
      return;
    }

    const success = searchParams.get('success');
    const sessionId = searchParams.get('session_id');

    if (success === 'true' || sessionId) {
      if (success === 'true') {
        toast.success('Subscription updated successfully!');
      }
      // Clean up URL parameters
      router.replace('/billing');
    }
  }, [activeContext, isLoading, router, searchParams]);

  if (isLoading || activeContext !== 'personal') {
    return (
      <div className="space-y-6">
        {header}
        <LoadingBlock label={isLoading ? 'Loading...' : 'Redirecting...'} className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      <BillingDashboard />
    </div>
  );
}
