'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { 
  CreditCard, 
  DollarSign, 
  Phone, 
  AlertTriangle, 
  ExternalLink, 
  TrendingUp, 
  Calendar, 
  FileText,
  Star,
  Zap,
  Crown,
  Building
} from 'lucide-react';
import { toast } from 'sonner';
import PlanSelector from './PlanSelector';
import type { PlanFeatures } from '@/lib/plans';

interface BillingData {
  subscriptionStatus: string;
  canMakeCall: boolean;
  totalUnbilledCost: number;
  totalBilledCost: number;
  unbilledCallCount: number;
  unbilledTotalMinutes: number;
  unbilledSuccessfulCalls: number;
  unbilledFailedCalls: number;
  totalCallCount: number;
  thresholdAmount: number;
  percentageToThreshold: number;
  remainingUsage: number;
  hasExceededUsageLimit: boolean;
  hasUnpaidInvoices: boolean;
  needsPaymentRetry: boolean;
  recentCalls: Array<{
    id: string;
    call_name: string;
    cost: number | null;
    status: string;
    created_at: string;
  }>;
  currentPeriodEnd: string | null;
  subscriptionId: string | null;
  recentInvoices: Array<{
    id: string;
    amount: number;
    status: string;
    invoice_type: string;
    created_at: string;
    hosted_invoice_url: string | null;
  }>;
}

interface PlanInfo {
  planKey: string | null;
  planName: string;
  subscriptionStatus: string;
  features: string[];
  supportLevel: string;
  techSupportHours: number;
  trialDays: number;
}

interface PlanWithPrice {
  key: string;
  plan: PlanFeatures;
  productId: string;
  priceId: string;
}

interface BillingDashboardProps {
  initialData?: BillingData | null;
}

export default function BillingDashboard({ initialData }: BillingDashboardProps) {
  const [data, setData] = useState<BillingData | null>(initialData || null);
  const [planInfo, setPlanInfo] = useState<PlanInfo | null>(null);
  const [availablePlans, setAvailablePlans] = useState<PlanWithPrice[]>([]);
  const [loading, setLoading] = useState(false);
  const [isManaging, setIsManaging] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    async function fetchData() {
      if (!data) {
        setLoading(true);
        try {
          const response = await fetch('/api/billing/dashboard');
          if (response.ok) {
            const billingData = await response.json() as BillingData;
            setData(billingData);
          }
        } catch (error) {
          console.error('Failed to fetch billing data:', error);
        } finally {
          setLoading(false);
        }
      }
    }

    async function fetchPlanInfo() {
      try {
        const response = await fetch('/api/billing/plan-info');
        if (response.ok) {
          const planData = await response.json() as PlanInfo;
          setPlanInfo(planData);
        }
      } catch (error) {
        console.error('Failed to fetch plan info:', error);
      }
    }

    async function fetchPlans() {
      try {
        const response = await fetch('/api/billing/plans');
        if (response.ok) {
          const planData = await response.json() as { plans: PlanWithPrice[] };
          setAvailablePlans(planData.plans);
        }
      } catch (error) {
        console.error('Failed to fetch plans:', error);
      }
    }

    fetchData();
    fetchPlanInfo();
    fetchPlans();
  }, [data]);

  const handlePlanSelect = async (planKey: string, priceId: string) => {
    try {
      const response = await fetch('/api/billing/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planKey, priceId })
      });
      
      const result = await response.json() as { url?: string };
      if (result.url) {
        window.location.href = result.url;
      }
    } catch (error) {
      console.error('Error selecting plan:', error);
      toast.error('Failed to start subscription process');
    }
  };

  const handleManageSubscription = async () => {
    setIsManaging(true);
    try {
      const response = await fetch('/api/billing/manage', {
        method: 'POST',
      });
      const result = await response.json() as { url?: string };
      if (result.url) {
        window.location.href = result.url;
      }
    } catch (error) {
      console.error('Error managing subscription:', error);
      toast.error('Failed to open billing portal');
    } finally {
      setIsManaging(false);
    }
  };

  const getPlanIcon = (planKey: string | null) => {
    switch (planKey) {
      case 'essential': return Star;
      case 'assisted': return Zap;
      case 'customized': return Crown;
      case 'enterprise': return Building;
      default: return CreditCard;
    }
  };

  const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString();

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center space-x-2">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-indigo-600"></div>
          <span>Loading billing information...</span>
        </div>
      </div>
    );
  }

  // If user has no subscription at all, show only plan selection
  if (!planInfo || !planInfo.subscriptionStatus || planInfo.subscriptionStatus === 'canceled' || planInfo.subscriptionStatus === 'incomplete') {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Choose Your Plan</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            Select the plan that best fits your needs. You can upgrade or downgrade at any time.
          </p>
        </div>
        <PlanSelector
          plans={availablePlans}
          currentPlanKey={planInfo?.planKey || null}
          onPlanSelect={handlePlanSelect}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Plan Overview */}
      <Card className="bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {(() => {
                const Icon = getPlanIcon(planInfo.planKey);
                return <Icon className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />;
              })()}
              <div>
                <CardTitle className="text-gray-900 dark:text-gray-100">{planInfo.planName}</CardTitle>
                <CardDescription className="flex items-center space-x-2">
                  <span className="text-gray-600 dark:text-gray-400">Status:</span>
                  <Badge 
                    variant={planInfo.subscriptionStatus === 'active' ? 'default' : planInfo.subscriptionStatus === 'trialing' ? 'secondary' : 'destructive'}
                    className={
                      planInfo.subscriptionStatus === 'active' 
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' 
                        : planInfo.subscriptionStatus === 'trialing'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                        : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                    }
                  >
                    {planInfo.subscriptionStatus === 'trialing' ? 'Trial' : 
                     planInfo.subscriptionStatus === 'active' ? 'Active' : 
                     planInfo.subscriptionStatus}
                  </Badge>
                </CardDescription>
              </div>
            </div>
            <Button onClick={handleManageSubscription} disabled={isManaging} variant="outline" className="border-indigo-200 text-indigo-600 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-400 dark:hover:bg-indigo-900/20">
              <ExternalLink className="h-4 w-4 mr-2" />
              {isManaging ? 'Opening...' : 'Manage Subscription'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-700/30 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Current Plan</p>
              <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">{planInfo.planName}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                {(() => {
                  const currentPlan = availablePlans.find(p => p.key === planInfo.planKey);
                  return `$${currentPlan?.plan.price || 0}/month`;
                })()}
              </p>
            </div>
            <div className="bg-white dark:bg-gray-700/30 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Next Billing Date</p>
              <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                {planInfo.subscriptionStatus === 'trialing' ? 'After trial ends' : 'Next month'}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                {planInfo.subscriptionStatus === 'trialing' ? '30-day free trial active' : 'Monthly billing cycle'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'plans', label: 'Plans' },
            { id: 'usage', label: 'Usage' },
            { id: 'invoices', label: 'Invoices' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Usage Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Current Usage</CardTitle>
                <DollarSign className="h-4 w-4 text-gray-600 dark:text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(data.totalUnbilledCost)}</div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {data.percentageToThreshold.toFixed(1)}% of ${(data.thresholdAmount / 100).toFixed(0)} limit
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Total Calls</CardTitle>
                <Phone className="h-4 w-4 text-gray-600 dark:text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data.totalCallCount}</div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {data.unbilledCallCount} unbilled
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Success Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-gray-600 dark:text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {data.unbilledCallCount > 0 
                    ? ((data.unbilledSuccessfulCalls / data.unbilledCallCount) * 100).toFixed(1)
                    : 0}%
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {data.unbilledSuccessfulCalls} successful calls
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Total Minutes</CardTitle>
                <Calendar className="h-4 w-4 text-gray-600 dark:text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data.unbilledTotalMinutes}</div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Unbilled minutes
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Alerts */}
          {(data.hasExceededUsageLimit || data.hasUnpaidInvoices || data.needsPaymentRetry) && (
            <Card className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  <CardTitle className="text-red-800 dark:text-red-200">Action Required</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.hasExceededUsageLimit && (
                  <p className="text-red-700 dark:text-red-300">
                    You have exceeded your usage limit. Please pay outstanding invoices to continue making calls.
                  </p>
                )}
                {data.hasUnpaidInvoices && (
                  <p className="text-red-700 dark:text-red-300">
                    You have unpaid invoices. Please review and pay them to maintain service.
                  </p>
                )}
                {data.needsPaymentRetry && (
                  <p className="text-red-700 dark:text-red-300">
                    Your last payment failed. Please update your payment method.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'plans' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-2">Choose Your Plan</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Select the plan that best fits your needs. You can upgrade or downgrade at any time.
            </p>
          </div>
          <PlanSelector
            plans={availablePlans}
            currentPlanKey={planInfo?.planKey || null}
            onPlanSelect={handlePlanSelect}
          />
        </div>
      )}

      {activeTab === 'usage' && (
        <div className="space-y-6">
          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="text-gray-900 dark:text-gray-100">Usage Details</CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">Detailed breakdown of your current usage</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Total Calls</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data.totalCallCount}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Unbilled Calls</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data.unbilledCallCount}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Success Rate</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {data.unbilledCallCount > 0 
                        ? ((data.unbilledSuccessfulCalls / data.unbilledCallCount) * 100).toFixed(1)
                        : 0}%
                    </p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Total Minutes</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data.unbilledTotalMinutes}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'invoices' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>Recent Invoices</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.recentInvoices.length > 0 ? (
                data.recentInvoices.map((invoice) => (
                  <div key={invoice.id} className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700 last:border-0">
                    <div>
                      <div className="font-medium capitalize">{invoice.invoice_type} Invoice</div>
                      <div className="text-sm text-gray-500">{formatDate(invoice.created_at)}</div>
                    </div>
                    <div className="text-right flex items-center space-x-3">
                      <div>
                        <div className="font-medium">{formatCurrency(invoice.amount)}</div>
                        <div className={`text-sm ${
                          invoice.status === 'paid' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {invoice.status}
                        </div>
                      </div>
                      {invoice.hosted_invoice_url && (
                        <Button variant="outline" size="sm" asChild>
                          <a href={invoice.hosted_invoice_url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">No invoices yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
