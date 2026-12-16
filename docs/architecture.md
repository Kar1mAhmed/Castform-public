# Architecture

Castform is a single Next.js 15 (App Router) application deployed to
Cloudflare Pages with `@cloudflare/next-on-pages`. Pages and API routes run
on the **edge runtime** (Cloudflare Workers), and talk to Cloudflare D1, R2
and KV through bindings, and to Vapi, Stripe, Google, Gemini and Resend over
HTTPS.

> **Refactor in progress.** The backend is moving from logic-in-route-handlers
> (`app/api/**/route.ts` + `app/lib/*`) to the layered structure below, and
> the frontend to a shared design system with typed API modules. Both styles
> exist side by side until the migration is complete. New code should follow
> the target layout.

## Overview

```mermaid
flowchart TB
  subgraph Browser
    UI["React pages & components<br/>app/(dashboard), app/components"]
  end

  subgraph Edge["Cloudflare Pages (edge runtime)"]
    MW["middleware.ts<br/>auth + billing gate"]
    Routes["app/api/**/route.ts<br/>HTTP only"]
    Services["app/server/services<br/>business rules"]
    Repos["app/server/db/repositories<br/>SQL"]
    Integrations["app/server/integrations<br/>API clients"]
  end

  subgraph Cloudflare["Cloudflare bindings"]
    D1[("D1<br/>CASTFORM_DB")]
    R2[("R2<br/>CASTFORM_R2")]
    KV[("KV<br/>CASTFORM_KV")]
  end

  subgraph External["External services"]
    Vapi
    Stripe
    Google["Google OAuth & Calendar"]
    Gemini
    Resend
  end

  UI -- "fetch + x-active-context" --> Routes
  UI --> MW
  Routes --> Services
  Services --> Repos
  Services --> Integrations
  Repos --> D1
  Services --> R2
  Integrations --> Vapi & Stripe & Google & Gemini & Resend
  Vapi -- "webhooks, book_meeting tool" --> Routes
  Stripe -- webhooks --> Routes
```

## Backend layers

Dependencies only point downward:

| Layer       | Location                                            | Responsibility                                                                                                                                         | Must not                                      |
| ----------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| Route       | `app/api/**/route.ts`                               | Authenticate, resolve the account context, validate input with zod, call one service, return JSON. Declares `export const runtime = 'edge'`.           | Contain SQL or business rules.                |
| Service     | `app/server/services/<domain>.service.ts`           | Business rules and orchestration (for example: create the Vapi assistant, then store the agent). Throws typed errors from `app/server/http/errors.ts`. | Touch `Request`/`Response` or write SQL.      |
| Repository  | `app/server/db/repositories/<domain>.repository.ts` | Parameterised SQL against D1 via `app/server/db/query.ts`.                                                                                             | Contain business rules or call external APIs. |
| Integration | `app/server/integrations/`                          | Thin clients for Vapi, Stripe, Google, Gemini and Resend.                                                                                              | Know about routes or the database.            |

Shared modules:

- `app/server/env.ts`: `getEnv()`, `getDb()`, `getKv()`, `getBucket()`; the
  only place that calls `getRequestContext()`.
- `app/server/http/`: `handle()` wrapper that turns thrown errors into
  `{ error, code }` responses, `parseJson()` with zod, `requireSession()` and
  `requireContext()`.
- `app/server/validation/`: zod schemas, one file per domain.
- `app/server/logger.ts`: leveled logging; debug is silent in production.

The conventions are documented in `app/server/README.md` (added by the
server refactor) and summarised in [CONTRIBUTING.md](../CONTRIBUTING.md#where-code-goes).

## Frontend

- `app/(dashboard)/*`: authenticated pages (agents, calls, contacts,
  phone-number, calendar, billing, teams, organization, profile,
  prompt-templates).
- `app/components/ui`: design-system primitives (Radix + Tailwind +
  `class-variance-authority`). Feature components live next to them in
  `app/components/<feature>`.
- Data fetching goes through typed API modules and hooks per feature, which
  wrap `apiClient()` from `app/lib/api-client.ts` so that every request
  carries the active account context.

## Request flow

A typical authenticated API call, for example creating an agent:

1. The browser calls `POST /api/agents` through `apiClient()`, which adds
   `x-active-context` when the user is working in a team account.
2. `middleware.ts` does **not** run for `/api/*` (see its `matcher`); API
   routes authenticate themselves.
3. The route calls `requireContext(req)` (legacy: `resolveActiveContext()` /
   `getEffectiveUserId()` in `app/lib/context.ts`), which loads the Auth.js
   session and resolves the account to act on.
4. The route validates the body with zod and calls the service.
5. The service creates the assistant (and, for agents with the
   `book_meeting` tool, a Vapi tool pointing at
   `<API_BASE_URL>/api/book-meeting`) and stores the agent through the
   repository, scoped to the resolved account ID.
6. Errors thrown anywhere below are converted to a JSON error response.

### Page requests

`middleware.ts` runs for every page (not API or static assets):

- Protected paths (`/dashboard`, `/agents`, `/billing`, `/calendar`, `/calls`,
  `/contacts`, `/teams`, `/phone-number`, `/profile`) redirect to `/` when
  signed out.
- Signed-in users without an active subscription are redirected to
  `/onboarding/billing-setup`, unless they are an active member of someone
  else's team (the owner's subscription covers them).
- Signed-in users visiting `/` are redirected to `/dashboard`.

## Authentication and team context

**Authentication** uses Auth.js v5 (`app/lib/auth.ts`) with JWT sessions and
two providers:

- **Google** OAuth. On first sign-in the user row is created from the Google
  profile.
- **Credentials**: username and password. Passwords are hashed with PBKDF2
  (100,000 iterations, Web Crypto) in `app/server/auth/password.ts` (formerly
  `app/lib/password.ts`). Sign-up is
  `POST /api/auth/signup`.

The session callback reloads the user from D1 on every request, so changes to
`subscription_status` or `can_make_calls` take effect immediately.

**Team context.** A user can own a personal account and be a member of other
users' accounts. All resources (agents, contacts, calls, phone numbers,
calendar) belong to an _account_, identified by the owner's user ID.

- The client stores the selected account in `localStorage.activeContext` and
  sends it as the `x-active-context` header: absent or `personal` for the
  user's own account, `team:<ownerUserId>` for a team account.
- The server verifies that the signed-in user is an active member of
  `<ownerUserId>` (`hasAccountAccess()` in `app/lib/team.ts`) and then scopes
  every query to that owner's ID. A header the user has no access to is
  rejected.
- `GET /api/team/accessible-accounts` lists the accounts the user can switch
  to.

## Integrations at a glance

| Service | Used for                                                                                                                   | Entry points                                                                                                     |
| ------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Vapi    | Assistants, tools, outbound calls (single and batch), Twilio number import, inbound agent assignment, call status webhooks | `/api/agents`, `/api/calls`, `/api/calls/batch`, `/api/phone-numbers`, `/api/webhooks/vapi`, `/api/book-meeting` |
| Stripe  | Plan subscriptions, Customer Portal, usage billing, webhooks                                                               | `/api/billing/*`, `/api/webhooks/stripe`                                                                         |
| Google  | Sign-in, Calendar connection and booking                                                                                   | Auth.js, `app/actions/calendar.ts`, `/api/oauth/google/callback`, `app/lib/calendar/`                            |
| Gemini  | Summarising an agent's website                                                                                             | `/api/summarize`                                                                                                 |
| Resend  | Transactional email (logged only when no API key is set)                                                                   | `app/server/integrations/resend.ts`                                                                              |

Details: [integrations/](README.md#integrations).

## Data model

Derived from [`migrations/`](../migrations). "Account" below means the owning
user's `Users.id`.

```mermaid
erDiagram
  Users ||--o{ Agents : owns
  Users ||--o{ ContactLists : owns
  ContactLists ||--o{ Contacts : contains
  Users ||--o{ Calls : owns
  Agents ||--o{ Calls : "placed by"
  Contacts ||--o{ Calls : "placed to"
  Users ||--o{ phone_numbers : owns
  Agents |o--o{ phone_numbers : "answers inbound"
  Users ||--o| Calendar : connects
  Users ||--o| Organizations : brands
  Users ||--o{ Team : "owner / member"
  Users ||--o{ PendingInvitations : invites
  Users ||--o{ subscriptions : has
  Users ||--o{ invoices : has
```

| Table                | Purpose                                                        | Notable columns                                                                                                                               |
| -------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `Users`              | Accounts.                                                      | `email`, `username`, `password_hash`, `auth_provider` (`google`/`credentials`), `stripe_customer_id`, `subscription_status`, `can_make_calls` |
| `Agents`             | Voice agents; `id` is also the Vapi assistant ID.              | `prompt`, `agent_goal`, `website_url`, `website_summary`, model / voice / transcriber settings, `language`, `tool`, `vapi_tool_id`            |
| `ContactLists`       | Named lists per account; a default list is created at sign-up. | `user_id`, `name`                                                                                                                             |
| `Contacts`           | People to call; owned through their list.                      | `list_id`, `name`, `phone_number`, `email`, `info`                                                                                            |
| `Calls`              | One row per call, updated by the Vapi webhook.                 | `agent_id`, `contact_id`, `status`, `end_reason`, `duration`, `cost`, `transcript`, `recording_url`, `billing_status`                         |
| `phone_numbers`      | Twilio numbers imported into Vapi.                             | `vapi_phone_number_id`, `number`, `inbound_agent_id`                                                                                          |
| `Calendar`           | Google Calendar connection with AES-GCM encrypted tokens.      | `access_token`, `refresh_token`, `expires_at`                                                                                                 |
| `Organizations`      | Organization name and logo (stored in R2). One per user.       | `name`, `logo_url`                                                                                                                            |
| `Team`               | Membership of existing users in an owner's account.            | `owner_id`, `member_id`, `status` (`pending`/`active`/`refused`), `expires_at`                                                                |
| `PendingInvitations` | Invitations to emails that have no account yet.                | `owner_id`, `member_email`, `status`                                                                                                          |
| `subscriptions`      | Stripe subscriptions.                                          | `id` (`sub_...`), `status`, `current_period_end`                                                                                              |
| `invoices`           | Stripe invoices (subscription and usage).                      | `invoice_type`, `amount` (cents), `status`, `hosted_invoice_url`                                                                              |

`Teams` and `Billing` from `001_init.sql` are unused stubs. See
[database.md](database.md) for the migration workflow.
