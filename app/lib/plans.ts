export interface PlanFeatures {
  name: string;
  price: number;
  interval: 'month';
  trialDays: number;
  features: string[];
  supportLevel: string;
  maxAgents: number | 'unlimited';
  maxPhoneNumbers: number | 'unlimited';
  onboardingCall: boolean;
  techSupportHours: number;
  dedicatedSupport: boolean;
  fullSetup: boolean;
  crmIntegration: boolean;
  csvImportAssistance: boolean;
  proactiveMonitoring: boolean;
  teamTraining: boolean;
  doneForYouHours: number;
}

export const SUBSCRIPTION_PLANS: Record<string, PlanFeatures> = {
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
      'CRM + calendar integrations (Google & Outlook)',
      'Tutorial library',
      'Email support',
      'Cancel anytime directly in the platform'
    ],
    supportLevel: 'email',
    maxAgents: 'unlimited',
    maxPhoneNumbers: 'unlimited',
    onboardingCall: false,
    techSupportHours: 0,
    dedicatedSupport: false,
    fullSetup: false,
    crmIntegration: true,
    csvImportAssistance: false,
    proactiveMonitoring: false,
    teamTraining: false,
    doneForYouHours: 0
  },
  assisted: {
    name: 'Assisted Plan',
    price: 199,
    interval: 'month',
    trialDays: 30,
    features: [
      'Everything in Essential Plan',
      '30-minute onboarding call',
      'Up to 3 hours/month of live tech support (Zoom, screen share, etc.)',
      'Email & chat support'
    ],
    supportLevel: 'email_chat',
    maxAgents: 'unlimited',
    maxPhoneNumbers: 'unlimited',
    onboardingCall: true,
    techSupportHours: 3,
    dedicatedSupport: false,
    fullSetup: false,
    crmIntegration: true,
    csvImportAssistance: false,
    proactiveMonitoring: false,
    teamTraining: false,
    doneForYouHours: 0
  },
  customized: {
    name: 'Customized Plan',
    price: 597,
    interval: 'month',
    trialDays: 0,
    features: [
      'Everything in Assisted Plan',
      'Full AI agent setup (script, voice, logic)',
      'CRM + automation integration (e.g., GoHighLevel, Hubspot, Salesforce etc)',
      'CSV lead import assistance',
      'Direct Email Support to dedicated rep',
      'Up to 5 hours/month of expert support via phone or zoom'
    ],
    supportLevel: 'dedicated_email',
    maxAgents: 'unlimited',
    maxPhoneNumbers: 'unlimited',
    onboardingCall: true,
    techSupportHours: 5,
    dedicatedSupport: true,
    fullSetup: true,
    crmIntegration: true,
    csvImportAssistance: true,
    proactiveMonitoring: false,
    teamTraining: false,
    doneForYouHours: 0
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
      'Up to 10 hours/month of done-for-you work'
    ],
    supportLevel: 'dedicated_manager',
    maxAgents: 'unlimited',
    maxPhoneNumbers: 'unlimited',
    onboardingCall: true,
    techSupportHours: 10,
    dedicatedSupport: true,
    fullSetup: true,
    crmIntegration: true,
    csvImportAssistance: true,
    proactiveMonitoring: true,
    teamTraining: true,
    doneForYouHours: 10
  }
};

export const STRIPE_PRODUCT_IDS = {
  essential: process.env.STRIPE_ESSENTIAL_PRODUCT_ID || 'prod_SpxjQvRuVREIyd',
  assisted: process.env.STRIPE_ASSISTED_PRODUCT_ID || 'prod_SstQK634TyITHa',
  customized: process.env.STRIPE_CUSTOMIZED_PRODUCT_ID || 'prod_SstR40qgWvl7TI',
  enterprise: process.env.STRIPE_ENTERPRISE_PRODUCT_ID || 'prod_SstS32vJuQXiHz'
};

export const STRIPE_PRICE_IDS = {
  essential: process.env.STRIPE_ESSENTIAL_PRICE_ID || 'price_1RuHoALOIjiNvI4ZY2zLAo3V',
  assisted: process.env.STRIPE_ASSISTED_PRICE_ID || 'price_1Rx7dzLOIjiNvI4ZtYzMFGIi',
  customized: process.env.STRIPE_CUSTOMIZED_PRICE_ID || 'price_1Rx7ekLOIjiNvI4Zk7nDBsDC',
  enterprise: process.env.STRIPE_ENTERPRISE_PRICE_ID || 'price_1Rx7fmLOIjiNvI4ZxKyuPrBP'
};

export function getPlanByProductId(productId: string): string | null {
  for (const [planKey, id] of Object.entries(STRIPE_PRODUCT_IDS)) {
    if (id === productId) {
      return planKey;
    }
  }
  return null;
}

export function getPlanFeatures(planKey: string): PlanFeatures | null {
  return SUBSCRIPTION_PLANS[planKey] || null;
}

export function getAllPlans(): Array<{ key: string; plan: PlanFeatures; productId: string; priceId: string }> {
  return Object.entries(SUBSCRIPTION_PLANS).map(([key, plan]) => ({
    key,
    plan,
    productId: STRIPE_PRODUCT_IDS[key as keyof typeof STRIPE_PRODUCT_IDS],
    priceId: STRIPE_PRICE_IDS[key as keyof typeof STRIPE_PRICE_IDS]
  }));
}
