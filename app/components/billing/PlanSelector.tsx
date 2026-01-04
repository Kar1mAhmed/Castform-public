'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Star, Zap, Crown, Building } from 'lucide-react';
import { toast } from 'sonner';
import type { PlanFeatures } from '@/lib/plans';

interface PlanSelectorProps {
  plans: Array<{ key: string; plan: PlanFeatures; productId: string; priceId: string }>;
  currentPlanKey: string | null;
  onPlanSelect: (planKey: string, priceId: string) => Promise<void>;
  isLoading?: boolean;
}

const planIcons = {
  essential: Star,
  assisted: Zap,
  customized: Crown,
  enterprise: Building
};

const planColors = {
  essential: 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700',
  assisted: 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700',
  customized: 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700',
  enterprise: 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
};

export default function PlanSelector({ plans, currentPlanKey, onPlanSelect, isLoading = false }: PlanSelectorProps) {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const handlePlanSelect = async (planKey: string, priceId: string) => {
    if (planKey === currentPlanKey) {
      toast.info('You are already on this plan');
      return;
    }

    setSelectedPlan(planKey);
    try {
      await onPlanSelect(planKey, priceId);
    } catch (error) {
      console.error('Error selecting plan:', error);
      toast.error('Failed to select plan. Please try again.');
    } finally {
      setSelectedPlan(null);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {plans.map(({ key, plan, productId, priceId }) => {
        const Icon = planIcons[key as keyof typeof planIcons];
        const isCurrentPlan = key === currentPlanKey;
        const isSelecting = selectedPlan === key;
        
        return (
          <Card 
            key={key} 
            className={`relative flex flex-col h-full ${planColors[key as keyof typeof planColors]} ${
              isCurrentPlan ? 'ring-2 ring-indigo-500' : ''
            }`}
          >
            {isCurrentPlan && (
              <Badge className="absolute -top-2 left-4 bg-indigo-500 text-white">
                Current Plan
              </Badge>
            )}
            
            <CardHeader className="text-center pb-4">
              <div className="flex justify-center mb-2">
                <Icon className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
              </div>
              <CardTitle className="text-xl font-bold">{plan.name}</CardTitle>
              <CardDescription className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                ${plan.price}
                <span className="text-sm font-normal text-gray-500">/month</span>
              </CardDescription>
              {plan.trialDays > 0 && (
                <Badge variant="secondary" className="mt-2">
                  {plan.trialDays} Days Free Trial
                </Badge>
              )}
            </CardHeader>

            <CardContent className="flex flex-col flex-grow space-y-4">
              <div className="space-y-2 flex-grow">
                {plan.features.map((feature, index) => (
                  <div key={index} className="flex items-start space-x-2">
                    <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-gray-600 dark:text-gray-300">{feature}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="space-y-1 text-xs text-gray-500 dark:text-gray-400">
                  <div>Support: {plan.supportLevel.replace('_', ' & ')}</div>
                  {plan.techSupportHours > 0 && (
                    <div>{plan.techSupportHours} hours/month tech support</div>
                  )}
                  {plan.onboardingCall && <div>Onboarding call included</div>}
                </div>
              </div>

              <Button
                onClick={() => handlePlanSelect(key, priceId)}
                disabled={isCurrentPlan || isLoading || isSelecting}
                className="w-full mt-auto"
                variant={isCurrentPlan ? 'secondary' : 'default'}
              >
                {isSelecting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Processing...
                  </>
                ) : isCurrentPlan ? (
                  'Current Plan'
                ) : (
                  `Select ${plan.name}`
                )}
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
