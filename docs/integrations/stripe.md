# Stripe (billing)

Castform bills accounts with Stripe: a monthly plan subscription plus usage
charges for call costs. Use **test mode** keys for development.

## How billing works in the app

- **Gate.** `middleware.ts` sends signed-in users whose
  `Users.subscription_status` is not `active` (or whose `can_make_calls` is
  false) to `/onboarding/billing-setup`, unless they are an active member of
  another account's team.
- **Plans.** Four plans are defined in `app/lib/plans.ts`: Essential ($149,
  30-day trial), Assisted ($199, 30-day trial), Customized ($597) and
  Enterprise ($1,490), all monthly. Each maps to a Stripe product and price
  through `STRIPE_<PLAN>_PRODUCT_ID` / `STRIPE_<PLAN>_PRICE_ID`. The trial
  is only given to first-time subscribers.
- **Subscribing.** `/onboarding/billing-setup` calls
  `POST /api/billing/setup-subscription`, and the billing page calls
  `POST /api/billing/subscribe`; both return a Stripe Checkout URL.
- **Managing.** `POST /api/billing/manage` returns a Customer Portal URL.
- **Usage.** Each finished call stores its Vapi `cost`. After every
  `end-of-call-report`, `checkAndChargeUsage()` in `app/server/services/billing.service.ts`
  creates a usage invoice when unbilled usage reaches
  `USAGE_THRESHOLD_CENTS`. `POST /api/billing/process-monthly` invoices all
  remaining unbilled usage; nothing schedules it, so it must be triggered
  externally (for example by a Cron Trigger).
- **State sync.** `/api/webhooks/stripe` updates users, `subscriptions` and
  `invoices` from Stripe events.

Other routes: `GET /api/billing/dashboard`, `GET /api/billing/plans`,
`GET /api/billing/plan-info`, `POST /api/billing/retry` (retry a failed
payment).

## Setup

### 1. API keys

Stripe Dashboard → **Developers → API keys**. Copy the secret key
(`sk_test_...`) into `STRIPE_SECRET_KEY`. The publishable key is not used.

### 2. Products and prices

Create four products in **Product catalog**, each with a recurring monthly
USD price matching `app/lib/plans.ts`, and set:

```
STRIPE_ESSENTIAL_PRODUCT_ID=prod_...   STRIPE_ESSENTIAL_PRICE_ID=price_...
STRIPE_ASSISTED_PRODUCT_ID=prod_...    STRIPE_ASSISTED_PRICE_ID=price_...
STRIPE_CUSTOMIZED_PRODUCT_ID=prod_...  STRIPE_CUSTOMIZED_PRICE_ID=price_...
STRIPE_ENTERPRISE_PRODUCT_ID=prod_...  STRIPE_ENTERPRISE_PRICE_ID=price_...
STRIPE_PRICE_ID=price_...              # used by the payment-retry flow; e.g. the Essential price
```

Set all of them: unset values fall back to IDs from the original Stripe
account, which do not exist in yours. Trials are applied by Castform, so the
prices themselves need no trial period.

### 3. Webhook

**Production.** Developers → Webhooks → _Add endpoint_:

- URL: `https://<your-domain>/api/webhooks/stripe`
- Events: `checkout.session.completed`, `invoice.payment_succeeded`,
  `invoice.payment_failed`, `customer.subscription.updated`,
  `customer.subscription.deleted`

Copy the endpoint's signing secret (`whsec_...`) into
`STRIPE_WEBHOOK_SECRET`. The handler verifies every request with it and
rejects unsigned ones.

**Local.** Install the [Stripe CLI](https://stripe.com/docs/stripe-cli),
run `stripe login`, then:

```bash
npm run stripe:listen   # stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Put the `whsec_...` it prints into `.dev.vars` as `STRIPE_WEBHOOK_SECRET`
and restart `npm run dev`.

### 4. Customer Portal

Settings → Billing → **Customer portal**: activate the test-mode portal link
and allow customers to update payment methods and cancel subscriptions.

## Testing

Use Stripe's [test cards](https://stripe.com/docs/testing), for example
`4242 4242 4242 4242` with any future date and CVC. Trigger events manually
with `stripe trigger invoice.payment_failed`.

To skip billing entirely during local development, see
[getting-started.md → First sign-in](../getting-started.md#first-sign-in).

## Before going live

- Switch to live keys and recreate the products, prices and webhook in live
  mode.
- `POST /api/billing/process-monthly` and the `/api/admin/*` billing actions
  must not be publicly callable; check their authentication before exposing
  them.
