'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import BillingDashboard from '@/components/billing/BillingDashboard';
import { useActiveContext } from '@/components/providers/ContextProvider';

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
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Billing & Usage</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage your subscription and monitor your usage</p>
        </div>
        
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-gray-100 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">
              {isLoading ? 'Loading...' : 'Redirecting...'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Billing & Usage</h1>
        <p className="text-gray-600 dark:text-gray-400">Manage your subscription and monitor your usage</p>
      </div>
      
      <BillingDashboard />
    </div>
  );
}
