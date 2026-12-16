'use client';

import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { Check, Star, Zap, Crown, Building } from 'lucide-react';
import { toast } from 'sonner';
import type { PlanWithPrice } from '@/features/billing/api';
import { cn } from '@/lib/utils';

interface PlanSelectorProps {
  plans: PlanWithPrice[];
  currentPlanKey: string | null;
  onPlanSelect: (planKey: string, priceId: string) => Promise<void>;
  isLoading?: boolean;
}

const planIcons = {
  essential: Star,
  assisted: Zap,
  customized: Crown,
  enterprise: Building,
};

export default function PlanSelector({
  plans,
  currentPlanKey,
  onPlanSelect,
  isLoading = false,
}: PlanSelectorProps) {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const handlePlanSelect = async (planKey: string, priceId: string) => {
    if (planKey === currentPlanKey) {
      toast.info('You are already on this plan');
      return;
    }

    setSelectedPlan(planKey);
    try {
      await onPlanSelect(planKey, priceId);
    } catch {
      toast.error('Failed to select plan. Please try again.');
    } finally {
      setSelectedPlan(null);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {plans.map(({ key, plan, priceId }) => {
        const Icon = planIcons[key as keyof typeof planIcons] ?? Star;
        const isCurrentPlan = key === currentPlanKey;
        const isSelecting = selectedPlan === key;

        return (
          <Card
            key={key}
            className={cn('relative flex h-full flex-col', isCurrentPlan && 'ring-2 ring-primary')}
          >
            {isCurrentPlan && <Badge className="absolute -top-2 left-4">Current Plan</Badge>}

            <CardHeader className="text-center pb-4">
              <div className="flex justify-center mb-2">
                <Icon className="h-8 w-8 text-primary" aria-hidden="true" />
              </div>
              <CardTitle className="text-xl font-bold">{plan.name}</CardTitle>
              <CardDescription className="text-2xl font-bold text-foreground">
                ${plan.price}
                <span className="text-sm font-normal text-muted-foreground">/month</span>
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
                    <Check
                      className="mt-0.5 h-4 w-4 flex-shrink-0 text-success"
                      aria-hidden="true"
                    />
                    <span className="text-sm text-muted-foreground">{feature}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4">
                <div className="space-y-1 text-xs text-muted-foreground">
                  <div>Support: {plan.supportLevel.replace('_', ' & ')}</div>
                  {plan.techSupportHours > 0 && (
                    <div>{plan.techSupportHours} hours/month tech support</div>
                  )}
                  {plan.onboardingCall && <div>Onboarding call included</div>}
                </div>
              </div>

              <Button
                onClick={() => handlePlanSelect(key, priceId)}
                disabled={isCurrentPlan || isLoading}
                loading={isSelecting}
                className="w-full mt-auto"
                variant={isCurrentPlan ? 'secondary' : 'default'}
              >
                {isSelecting
                  ? 'Processing...'
                  : isCurrentPlan
                    ? 'Current Plan'
                    : `Select ${plan.name}`}
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
