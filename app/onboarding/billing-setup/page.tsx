'use client';

import { useState, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Shield, CreditCard, Users, Clock, DollarSign, AlertCircle, LogOut } from 'lucide-react';
import { toast } from 'sonner';

interface PendingInvitation {
  id: string;
  owner_name: string;
  owner_email: string;
  invited_at: string;
  expires_at: string;
}

interface PlanFeatures {
  name: string;
  price: number;
  interval: 'month';
  trialDays: number;
  features: string[];
  supportLevel: string;
  popular?: boolean;
}

const PLANS: Record<string, PlanFeatures> = {
  essential: {
    name: 'Essential Plan',
    price: 149,
    interval: 'month',
    trialDays: 30,
    features: [
      'Unlimited AI agents',
      'Unlimited scripting & editing', 
      'Unlimited phone number connections',
      'AI call dashboard & call logs',
      'CRM + calendar integrations',
      'Tutorial library',
      'Email support'
    ],
    supportLevel: 'email'
  },
  assisted: {
    name: 'Assisted Plan',
    price: 199,
    interval: 'month',
    trialDays: 30,
    features: [
      'Everything in Essential Plan',
      '30-minute onboarding call',
      'Up to 3 hours/month live tech support',
      'Email & chat support'
    ],
    supportLevel: 'email_chat',
    popular: true
  },
  customized: {
    name: 'Customized Plan',
    price: 597,
    interval: 'month',
    trialDays: 0,
    features: [
      'Everything in Assisted Plan',
      'Full AI agent setup',
      'CRM + automation integration',
      'CSV lead import assistance',
      'Direct email support to dedicated rep',
      'Up to 5 hours/month expert support'
    ],
    supportLevel: 'dedicated_email'
  },
  enterprise: {
    name: 'Enterprise Plan',
    price: 1490,
    interval: 'month',
    trialDays: 0,
    features: [
      'Everything in Customized Plan',
      'Dedicated AI success manager',
      'Full AI & automation management',
      'Proactive improvements & monitoring',
      'Team onboarding & training',
      'Up to 10 hours/month done-for-you work'
    ],
    supportLevel: 'dedicated_manager'
  }
};

export default function OnboardingBillingPage() {
  const { data: session } = useSession();
  const [pendingInvitations, setPendingInvitations] = useState<PendingInvitation[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [cardholderName, setCardholderName] = useState('');
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    const fetchPendingInvitations = async () => {
      if (!session?.user?.email) return;
      
      try {
        console.log('🔍 Fetching pending invitations for:', session.user.email);
        const response = await fetch('/api/team/pending-invitations');
        if (response.ok) {
          const data = await response.json() as { pendingInvitations: PendingInvitation[] };
          setPendingInvitations(data.pendingInvitations || []);
          console.log('✅ Pending invitations loaded:', data.pendingInvitations?.length || 0);
        }
      } catch (error) {
        console.error('❌ Failed to fetch pending invitations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPendingInvitations();
  }, [session?.user?.email]);

  const handlePlanSelection = (planKey: string) => {
    setSelectedPlan(planKey);
    setShowPaymentForm(true);
    setPaymentError('');
    console.log('📋 Plan selected:', planKey);
  };

  const handleAcceptInvitation = async (invitationId: string) => {
    try {
      console.log('🤝 Accepting team invitation:', invitationId);
      const response = await fetch('/api/team/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitationId })
      });

      if (response.ok) {
        const result = await response.json() as { success?: boolean; ownerId?: string; message?: string };
        console.log('✅ Team invitation accepted:', result);
        
        // If we got the owner ID, set the team context and redirect
        if (result.ownerId) {
          // Set team context in localStorage for the frontend
          localStorage.setItem('activeContext', `team:${result.ownerId}`);
          console.log('🔄 Set team context to owner:', result.ownerId);
        }
        
        toast.success(result.message || 'Team invitation accepted!');
        
        // Small delay to show success message
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1500);
      } else {
        const error = await response.json() as { error?: string };
        console.error('❌ Failed to accept invitation:', error);
        const errorMsg = error.error || 'Failed to accept team invitation. Please try again.';
        setPaymentError(errorMsg);
        toast.error(errorMsg);
      }
    } catch (error) {
      console.error('❌ Error accepting invitation:', error);
      const errorMsg = 'Network error. Please try again.';
      setPaymentError(errorMsg);
      toast.error(errorMsg);
    }
  };

  const handleStartTrial = async () => {
    if (!selectedPlan || !cardholderName.trim()) {
      const errorMsg = 'Please enter cardholder name';
      setPaymentError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    setProcessingPayment(true);
    setPaymentError('');

    try {
      console.log('🚀 Starting subscription for plan:', selectedPlan);
      toast.loading('Setting up your subscription...', { id: 'subscription-setup' });
      
      // Create subscription with trial
      const response = await fetch('/api/billing/setup-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planKey: selectedPlan,
          cardholderName: cardholderName.trim(),
          paymentMethodId: 'pm_card_visa' // Test payment method for sandbox
        })
      });

      const data = await response.json() as { error?: string; success?: boolean; message?: string; details?: any };

      if (response.ok && data.success) {
        console.log('✅ Subscription created successfully:', data);
        toast.success(data.message || 'Subscription created successfully!', { id: 'subscription-setup' });
        
        // Small delay to show success message
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1500);
      } else {
        const errorMsg = data.error || 'Failed to start trial. Please try again.';
        console.error('❌ Failed to create subscription:', data);
        setPaymentError(errorMsg);
        toast.error(errorMsg, { id: 'subscription-setup' });
        
        // Show detailed error info in console for debugging
        if (data.details) {
          console.error('🔍 Error details:', data.details);
          toast.error(`Details: ${JSON.stringify(data.details)}`, { duration: 10000 });
        }
      }
    } catch (error) {
      const errorMsg = 'Network error. Please try again.';
      console.error('❌ Error starting trial:', error);
      setPaymentError(errorMsg);
      toast.error(errorMsg, { id: 'subscription-setup' });
    } finally {
      setProcessingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading your account setup...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-800 text-white py-12">
        <div className="max-w-4xl mx-auto px-4">
          {/* Sign Out Button */}
          <div className="flex justify-end mb-6">
            <Button
              onClick={() => signOut({ callbackUrl: '/' })}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
          
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-3xl md:text-4xl font-bold mb-4">
                Welcome to Castform, {session?.user?.name}!
              </h1>
              <p className="text-xl text-indigo-100">
                Choose how you'd like to get started with AI voice automation
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Team Invitations Section */}
        {pendingInvitations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mb-12"
          >
            <Card className="p-8 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-3 mb-6">
                <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  Join an Existing Team
                </h2>
              </div>
              
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                You've been invited to join {pendingInvitations.length} team{pendingInvitations.length > 1 ? 's' : ''}. 
                Team members get access to shared billing and don't need individual subscriptions.
              </p>

              <div className="space-y-4">
                {pendingInvitations.map((invitation) => (
                  <div key={invitation.id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-gray-100">
                        Invited by {invitation.owner_name}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {invitation.owner_email} • Invited {new Date(invitation.invited_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleAcceptInvitation(invitation.id)}
                        className="bg-green-600 hover:bg-green-700 text-white"
                        disabled={processingPayment}
                      >
                        Accept
                      </Button>
                      <Button variant="outline" className="text-gray-600 dark:text-gray-400">
                        Decline
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  💡 <strong>Team Billing:</strong> When you join a team, the team owner handles all billing. 
                  You'll get full access to Castform without needing your own subscription.
                </p>
              </div>
            </Card>
          </motion.div>
        )}

        {/* Plan Selection Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Select Your Plan
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400">
              Start with a 30-day free trial. No commitment, cancel anytime.
            </p>
          </div>

          {/* Plan Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {Object.entries(PLANS).map(([planKey, plan]) => (
              <motion.div
                key={planKey}
                whileHover={{ scale: 1.02 }}
                className="relative"
              >
                <Card 
                  className={`p-6 cursor-pointer transition-all duration-200 ${
                    selectedPlan === planKey 
                      ? 'ring-2 ring-indigo-500 border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' 
                      : 'hover:shadow-lg border-gray-200 dark:border-gray-700'
                  }`}
                  onClick={() => handlePlanSelection(planKey)}
                >
                  {plan.popular && (
                    <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-orange-500 text-white">
                      Most Popular
                    </Badge>
                  )}
                  
                  <div className="text-center mb-6">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                      {plan.name}
                    </h3>
                    <div className="space-y-1">
                      {plan.trialDays > 0 ? (
                        <>
                          <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                            <span className="line-through text-gray-400 text-lg mr-2">
                              ${plan.price}
                            </span>
                            $0
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            for first 30 days
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-500">
                            Then ${plan.price}/month
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                            ${plan.price}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            per month
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-500">
                            No trial period
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {plan.features.map((feature, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {feature}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6">
                    <Button 
                      className={`w-full ${
                        selectedPlan === planKey
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100'
                      }`}
                    >
                      {selectedPlan === planKey ? 'Selected' : 'Select Plan'}
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Payment Form Section */}
          {showPaymentForm && selectedPlan && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Card className="p-8 max-w-2xl mx-auto">
                <div className="flex items-center gap-3 mb-6">
                  <CreditCard className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    Payment Information
                  </h3>
                </div>

                {/* Error Display */}
                {paymentError && (
                  <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                      <p className="text-red-700 dark:text-red-300">{paymentError}</p>
                    </div>
                  </div>
                )}

                {/* Billing Summary */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6 mb-6">
                  <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">
                    Billing Summary
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Today's Charge:</span>
                      <span className="font-semibold text-green-600 dark:text-green-400">
                        {PLANS[selectedPlan]?.trialDays > 0 ? '$0.00' : `$${PLANS[selectedPlan]?.price || 0}.00`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Trial Period:</span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {PLANS[selectedPlan]?.trialDays > 0 ? '30 days free' : 'No trial'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">
                        {PLANS[selectedPlan]?.trialDays > 0 ? 'Next Billing Date:' : 'First Billing Date:'}
                      </span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {PLANS[selectedPlan]?.trialDays > 0 
                          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString()
                          : 'Immediately'
                        }
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 dark:border-gray-700 pt-2">
                      <span className="text-gray-600 dark:text-gray-400">
                        {PLANS[selectedPlan]?.trialDays > 0 ? 'Monthly Charge:' : 'Monthly Subscription:'}
                      </span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        ${PLANS[selectedPlan]?.price || 0}/month 
                        {PLANS[selectedPlan]?.trialDays > 0 && ` starting ${new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString()}`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Usage Billing Notice */}
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <DollarSign className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
                    <div>
                      <h5 className="font-semibold text-amber-800 dark:text-amber-200 mb-1">
                        Usage-Based Billing
                      </h5>
                      <p className="text-sm text-amber-700 dark:text-amber-300">
                        If your monthly usage exceeds $25, you'll be billed immediately regardless of your trial status. 
                        All usage is tracked in real-time in your dashboard.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment Form */}
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Card Number
                    </label>
                    <div className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700">
                      <input
                        type="text"
                        placeholder="4242 4242 4242 4242"
                        className="w-full bg-transparent text-gray-900 dark:text-gray-100 outline-none"
                        defaultValue="4242 4242 4242 4242"
                        disabled
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Test card for sandbox mode
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Expiry Date
                      </label>
                      <div className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700">
                        <input
                          type="text"
                          placeholder="12/34"
                          className="w-full bg-transparent text-gray-900 dark:text-gray-100 outline-none"
                          defaultValue="12/34"
                          disabled
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        CVC
                      </label>
                      <div className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700">
                        <input
                          type="text"
                          placeholder="123"
                          className="w-full bg-transparent text-gray-900 dark:text-gray-100 outline-none"
                          defaultValue="123"
                          disabled
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Cardholder Name *
                    </label>
                    <input
                      type="text"
                      value={cardholderName}
                      onChange={(e) => setCardholderName(e.target.value)}
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="John Doe"
                      required
                    />
                  </div>
                </div>

                {/* Security Notice */}
                <div className="flex items-center gap-2 mb-6 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <Shield className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <span className="text-sm text-green-700 dark:text-green-300">
                    Your payment information is secure and encrypted • Powered by Stripe
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4">
                  <Button 
                    onClick={handleStartTrial}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25"
                    disabled={!selectedPlan || processingPayment || !cardholderName.trim()}
                  >
                    {processingPayment ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                                              <>
                          <Clock className="h-4 w-4 mr-2" />
                          {PLANS[selectedPlan]?.trialDays > 0 ? 'Start Free Trial' : 'Subscribe Now'}
                        </>
                      )}
                    </Button>
                  
                  {pendingInvitations.length > 0 && (
                    <Button 
                      variant="outline" 
                      onClick={() => setShowPaymentForm(false)}
                      className="text-gray-600 dark:text-gray-400"
                      disabled={processingPayment}
                    >
                      Back to Teams
                    </Button>
                  )}
                </div>

                {/* Terms Notice */}
                <div className="mt-6 text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-500">
                    By starting your trial, you agree to our{' '}
                    <a href="/terms" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                      Terms of Service
                    </a>{' '}
                    and{' '}
                    <a href="/privacy" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                      Privacy Policy
                    </a>
                    . Cancel anytime during your trial with no charges.
                  </p>
                </div>
              </Card>
            </motion.div>
          )}
        </motion.div>

        {/* No Invitations State */}
        {pendingInvitations.length === 0 && !showPaymentForm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-center"
          >
            <Card className="p-6 max-w-md mx-auto bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <Users className="h-8 w-8 text-gray-400 mx-auto mb-3" />
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                No Team Invitations
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Request a team owner to invite your email: <br />
                <code className="bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded text-xs mt-2 inline-block">
                  {session?.user?.email}
                </code>
              </p>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
} 