<div align="center">

<img src="public/brand/castform-mark.png" alt="Castform logo" width="72" />

# Castform

**Build AI voice agents, then let them make and take phone calls for your business.**

[![CI](https://github.com/Kar1mAhmed/Castform-public/actions/workflows/ci.yml/badge.svg)](https://github.com/Kar1mAhmed/Castform-public/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-F38020?logo=cloudflare&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

[Features](#features) · [How it works](#how-it-works) · [Quick start](#quick-start) ·
[Docs](docs/README.md) · [Architecture](docs/architecture.md) ·
[Deployment](docs/deployment.md) · [Contributing](CONTRIBUTING.md)

</div>

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="Castform dashboard with call stats, call volume and recent calls" width="900" />
</p>

Castform is a web app for creating voice agents on [Vapi](https://vapi.ai),
running outbound call campaigns against your contact lists, answering inbound
calls on your own phone numbers, and booking meetings straight into Google
Calendar. It runs on Cloudflare Pages at the edge.

> Screenshots show the real UI with fictional sample data (people, numbers
> and companies are made up).

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Voice agents</h3>
      <p>Configure prompt, goal, first message, language, LLM, voice and
      transcriber; start from prompt templates; personalise each call with
      <code>{{name}}</code>, <code>{{email}}</code>, <code>{{phone_number}}</code>
      and <code>{{info}}</code>.</p>
      <img src="docs/screenshots/agents.png" alt="Agents list" />
    </td>
    <td width="50%" valign="top">
      <h3>Agent builder and website knowledge</h3>
      <p>One form for identity, behaviour, model, voice and tools. Summarise a
      company website with Gemini and add it to the agent's context.</p>
      <img src="docs/screenshots/agent-builder.png" alt="Edit agent dialog" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Contacts and campaigns</h3>
      <p>Organise contacts in lists, import them from CSV, then call one
      contact or a batch of up to 100 contacts at once.</p>
      <img src="docs/screenshots/contacts.png" alt="Contacts list with CSV import and batch call" />
    </td>
    <td width="50%" valign="top">
      <h3>Call history</h3>
      <p>Status, duration, cost, end reason and recording for every call,
      kept up to date by Vapi webhooks.</p>
      <img src="docs/screenshots/calls.png" alt="Call history table" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Transcripts</h3>
      <p>Read the full transcript of any call next to its duration, cost and
      outcome.</p>
      <img src="docs/screenshots/call-transcript.png" alt="Call transcript dialog" />
    </td>
    <td width="50%" valign="top">
      <h3>Billing</h3>
      <p>Stripe subscriptions with four plans, trials, the Customer Portal and
      usage-based invoicing for call costs.</p>
      <img src="docs/screenshots/billing.png" alt="Billing and usage page" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Teams</h3>
      <p>Invite members to your account, switch between personal and team
      workspaces, and brand your organization with a logo.</p>
      <img src="docs/screenshots/teams.png" alt="Teams page with accessible accounts and members" />
    </td>
    <td width="50%" valign="top">
      <h3>Landing page, light and dark</h3>
      <p>Marketing site with sign-in (Google or username and password). The
      whole app follows the system light or dark theme.</p>
      <img src="docs/screenshots/landing.png" alt="Landing page hero" />
    </td>
  </tr>
</table>

Also included:

- **Inbound calls.** Connect your Twilio number and choose which agent answers it.
- **Meeting booking.** Agents with the `book_meeting` tool create events in the
  connected Google Calendar during the call.

<details>
<summary>More screenshots (dark mode, mobile)</summary>

<p align="center">
  <img src="docs/screenshots/dashboard-dark.png" alt="Dashboard in dark mode" width="720" />
  &nbsp;
  <img src="docs/screenshots/landing-mobile.png" alt="Landing page on a phone" width="240" />
</p>

</details>

## How it works

```mermaid
flowchart LR
  A["Create an agent<br/>prompt, voice, model, tools"] --> B["Import contacts<br/>lists + CSV"]
  B --> C["Launch a campaign<br/>one contact or up to 100"]
  C --> D["Vapi places the calls<br/>from your Twilio number"]
  D --> E["Call history<br/>status, cost, transcript, recording"]
  D --> F["Google Calendar<br/>meetings booked during the call"]
```

1. **Create an agent** with its prompt, goal, voice, LLM and (optionally) the
   `book_meeting` tool.
2. **Import contacts** into a list from CSV (see
   [`examples/contacts.sample.csv`](examples/contacts.sample.csv)).
3. **Launch a campaign**: select contacts and an agent; Castform starts the
   calls through Vapi from your connected number.
4. **Review results**: Vapi webhooks update each call with its status,
   duration, cost, transcript and recording. Meetings the agent books land in
   your Google Calendar.

Inbound calls work the same way: the agent you assign to your number answers.

## Tech stack

| Area         | Technology                                                                  |
| ------------ | --------------------------------------------------------------------------- |
| Framework    | Next.js 15 (App Router), React 19, TypeScript                               |
| Hosting      | Cloudflare Pages via `@cloudflare/next-on-pages` (edge runtime)             |
| Data         | Cloudflare D1 (SQLite), R2 (logos), KV                                      |
| Auth         | Auth.js (NextAuth v5): Google OAuth + credentials, JWT sessions             |
| UI           | Tailwind CSS, Radix UI, `class-variance-authority`, Framer Motion, Sonner   |
| Validation   | zod                                                                         |
| Integrations | Vapi (voice, telephony via Twilio), Stripe, Google Calendar, Gemini, Resend |
| Tooling      | ESLint, Prettier, Wrangler, GitHub Actions                                  |

## Architecture

```mermaid
flowchart LR
  Browser["Browser<br/>React UI"] -->|"fetch + x-active-context"| Routes
  subgraph Pages["Cloudflare Pages (edge)"]
    Routes["API routes<br/>app/api"] --> Services["Services<br/>app/server/services"]
    Services --> Repos["Repositories<br/>app/server/db"]
    Services --> Integrations["Integrations<br/>app/server/integrations"]
  end
  Repos --> D1[("D1")]
  Services --> R2[("R2")]
  Integrations --> Vapi & Stripe & Google["Google<br/>OAuth / Calendar / Gemini"] & Resend
  Vapi -->|webhooks| Routes
  Stripe -->|webhooks| Routes
```

API routes stay thin (auth, validation, response), services hold the business
rules, repositories hold the SQL, and integrations wrap external APIs. Every
resource belongs to an account; the `x-active-context` header selects the
personal or a team account. Full details in
[docs/architecture.md](docs/architecture.md).

<details>
<summary>Project structure</summary>

```
.
├── app/
│   ├── (dashboard)/      # Authenticated pages: agents, calls, contacts, billing, teams, ...
│   │   └── _shell/       # Sidebar, mobile nav and account switcher
│   ├── api/              # Edge API routes (thin HTTP layer) and webhooks
│   ├── server/           # Backend layers: services, db/repositories, integrations, http, env
│   ├── features/         # Dashboard features: typed API module, hooks and components per feature
│   ├── components/
│   │   ├── ui/           # Design-system primitives (Button, Dialog, Table, ...)
│   │   └── landing/, auth/, ...  # Marketing and auth components
│   ├── hooks/            # Shared React hooks (useResource, useAsyncAction, ...)
│   ├── lib/              # Client helpers: API client, shared types, plan catalogue
│   ├── actions/          # Server actions (Google Calendar connect)
│   ├── onboarding/       # Billing setup after sign-up
│   └── admin/            # Internal admin page
├── migrations/           # D1 schema, applied in filename order
├── docs/                 # Guides (start at docs/README.md) and screenshots
├── scripts/setup.mjs     # One-command local setup
├── examples/             # Sample contacts CSV
├── middleware.ts         # Auth and billing gate for pages
├── wrangler.jsonc        # Cloudflare bindings (D1, KV, R2)
└── .dev.vars.example     # Local environment template
```

</details>

## Quick start

**Prerequisites:** Node.js 22.19+ and npm. No Cloudflare account is needed for
local development.

```bash
git clone https://github.com/Kar1mAhmed/Castform-public.git castform
cd castform
npm run setup   # install, create .dev.vars with generated secrets, migrate the local DB
npm run dev     # http://localhost:3000
```

Then sign up with a username and password. New accounts are sent to billing
setup; to skip Stripe locally, see
[First sign-in](docs/getting-started.md#first-sign-in).

> **Windows:** Smart App Control can block Wrangler's local runtime
> (`spawn UNKNOWN`). Run the project in WSL 2; see
> [Troubleshooting → Windows](docs/getting-started.md#windows-smart-app-control-blocks-wrangler).

<details>
<summary>Manual steps (what <code>npm run setup</code> does)</summary>

```bash
npm install
cp .dev.vars.example .dev.vars
# set AUTH_SECRET:     npx auth secret
# set ENCRYPTION_KEY:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npm run db:migrate:local
npm run dev
```

</details>

## Configuration

The app boots with only `AUTH_SECRET` and `ENCRYPTION_KEY` (generated by
`npm run setup`). Add keys to `.dev.vars` to enable more. Every variable is
described in [docs/configuration.md](docs/configuration.md).

<details>
<summary>Which features need which keys</summary>

| Feature                                           | Keys                                                                 | Guide                                                          |
| ------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------- |
| Username/password sign-in, contacts, teams, logos | none                                                                 | [getting-started](docs/getting-started.md)                     |
| Agents, calls, campaigns, phone numbers           | `VAPI_PRIVATE_KEY` (+ `VAPI_SECRET` recommended)                     | [Vapi](docs/integrations/vapi.md)                              |
| Google sign-in, Calendar booking                  | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                           | [Google](docs/integrations/google.md)                          |
| Website summaries                                 | `GEMINI_API_KEY`                                                     | [Google](docs/integrations/google.md#gemini-website-summaries) |
| Subscriptions and usage billing                   | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, plan product/price IDs | [Stripe](docs/integrations/stripe.md)                          |
| Transactional email (logged only without a key)   | `RESEND_API_KEY`, `EMAIL_FROM`                                       | [Email](docs/integrations/email-auth.md)                       |
| `/admin`                                          | `ADMIN_USERNAME`, `ADMIN_PASSWORD`                                   | [Configuration](docs/configuration.md#admin-page)              |

</details>

<details>
<summary>Scripts</summary>

| Command                     | What it does                                             |
| --------------------------- | -------------------------------------------------------- |
| `npm run setup`             | One-command local setup (idempotent)                     |
| `npm run dev`               | Next.js dev server with local D1/KV/R2                   |
| `npm run check`             | `typecheck` + `lint`; run before every PR                |
| `npm run typecheck`         | `tsc --noEmit`                                           |
| `npm run lint`              | ESLint                                                   |
| `npm run build`             | `next build`                                             |
| `npm run start`             | Serve a `next build` with Node (not how production runs) |
| `npm run db:migrate:local`  | Apply migrations to the local D1 database                |
| `npm run db:migrate:remote` | Apply migrations to the Cloudflare D1 database           |
| `npm run pages:build`       | Build for Cloudflare Pages (`@cloudflare/next-on-pages`) |
| `npm run preview`           | Build and run the Pages output locally with Wrangler     |
| `npm run deploy`            | Build and deploy to Cloudflare Pages                     |
| `npm run cf-typegen`        | Regenerate binding types in `env.d.ts`                   |
| `npm run stripe:listen`     | Forward Stripe webhooks to `localhost:3000` (Stripe CLI) |

</details>

## Deployment

Production runs on Cloudflare Pages: create the D1 database, KV namespace and
R2 bucket, put their IDs in `wrangler.jsonc`, set secrets with
`wrangler pages secret put`, run `npm run db:migrate:remote`, then
`npm run deploy`. Point the Stripe and Vapi webhooks at
`/api/webhooks/stripe` and `/api/webhooks/vapi`. Step by step:
[docs/deployment.md](docs/deployment.md).

## Documentation

| Guide                                                    | What it covers                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Getting started](docs/getting-started.md)               | Local setup, first sign-in, troubleshooting (including Windows)          |
| [Architecture](docs/architecture.md)                     | Layers, request flow, authentication and team context, data model        |
| [Configuration](docs/configuration.md)                   | Every binding and environment variable                                   |
| [Database](docs/database.md)                             | D1 migrations: applying, creating, rules                                 |
| [Deployment](docs/deployment.md)                         | Cloudflare Pages: resources, secrets, migrations, deploy, webhook URLs   |
| [Vapi](docs/integrations/vapi.md)                        | Voice agents, calls and campaigns, phone numbers, webhooks, booking tool |
| [Google](docs/integrations/google.md)                    | Sign in with Google, Calendar booking, Gemini website summaries          |
| [Stripe](docs/integrations/stripe.md)                    | Plans, subscriptions, usage billing, webhooks                            |
| [Email & password auth](docs/integrations/email-auth.md) | Username/password sign-in, Resend email status                           |

Index: [docs/README.md](docs/README.md).

## Contributing

Branch naming, commit style, the `npm run check` requirement and the rules
for where code goes are in [CONTRIBUTING.md](CONTRIBUTING.md). CI runs
typecheck, lint and a production build on every pull request.

## License

No license has been granted. All rights reserved by the repository owner;
contact the owner before using this code.
