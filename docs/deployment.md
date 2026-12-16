# Deployment

Castform deploys to **Cloudflare Pages**. `@cloudflare/next-on-pages` turns
the Next.js build into a Pages project (static assets plus edge functions),
and [`wrangler.jsonc`](../wrangler.jsonc) declares the project's bindings.

You need a Cloudflare account and the Wrangler CLI from this repo
(`npx wrangler ...`). Sign in once with `npx wrangler login`.

> `@cloudflare/next-on-pages` does not support building on native Windows.
> Build from macOS, Linux, WSL 2 or CI.

## 1. Create the Cloudflare resources

```bash
npx wrangler d1 create castform-voice
npx wrangler kv namespace create CASTFORM_KV
npx wrangler r2 bucket create castform-assets
```

Each command prints an ID (R2 uses the bucket name).

## 2. Put the IDs in `wrangler.jsonc`

Replace the placeholders:

```jsonc
"d1_databases": [{ "binding": "CASTFORM_DB", "database_name": "castform-voice",
                   "database_id": "<id from d1 create>", "migrations_dir": "migrations" }],
"kv_namespaces": [{ "binding": "CASTFORM_KV", "id": "<id from kv namespace create>" }],
"r2_buckets":    [{ "binding": "CASTFORM_R2", "bucket_name": "castform-assets" }]
```

These IDs are not secrets. Whether to commit them is up to the maintainer; for
a fork, keep them in your fork's copy of the file.

## 3. Create the Pages project

```bash
npx wrangler pages project create castform-voice --production-branch main
```

The project name must match `name` in `wrangler.jsonc`.

## 4. Set secrets

Set every variable from [configuration.md](configuration.md) that you use,
with production values:

```bash
npx wrangler pages secret put AUTH_SECRET
npx wrangler pages secret put ENCRYPTION_KEY
npx wrangler pages secret put AUTH_URL          # https://your-domain
npx wrangler pages secret put NEXTAUTH_URL      # https://your-domain
npx wrangler pages secret put API_BASE_URL      # https://your-domain
npx wrangler pages secret put GOOGLE_CLIENT_ID
npx wrangler pages secret put GOOGLE_CLIENT_SECRET
npx wrangler pages secret put VAPI_PRIVATE_KEY
npx wrangler pages secret put VAPI_SECRET
npx wrangler pages secret put GEMINI_API_KEY
npx wrangler pages secret put RESEND_API_KEY
npx wrangler pages secret put EMAIL_FROM
npx wrangler pages secret put STRIPE_SECRET_KEY
npx wrangler pages secret put STRIPE_WEBHOOK_SECRET
# ...and the STRIPE_*_PRODUCT_ID / STRIPE_*_PRICE_ID values, ADMIN_USERNAME, ADMIN_PASSWORD
```

Each command prompts for the value. Use a **new** `AUTH_SECRET` and
`ENCRYPTION_KEY` for production, not the ones from `.dev.vars`. You can also
manage them in the dashboard under _Workers & Pages → castform-voice →
Settings → Variables and Secrets_.

## 5. Apply migrations

```bash
npm run db:migrate:remote
```

Run this before every deploy that includes new files in `migrations/`. It
only applies migrations that have not been applied yet (see
[database.md](database.md)).

## 6. Deploy

```bash
npm run deploy
```

This runs `npm run pages:build` (`npx @cloudflare/next-on-pages`, output in
`.vercel/output/static`) and then `wrangler pages deploy`. To try the
production build locally first: `npm run preview`.

### Deploying from Git instead

You can connect the repository in the Cloudflare dashboard (_Workers & Pages →
Create → Pages → Connect to Git_) with:

| Setting                | Value                           |
| ---------------------- | ------------------------------- |
| Build command          | `npx @cloudflare/next-on-pages` |
| Build output directory | `.vercel/output/static`         |
| Environment variable   | `NODE_VERSION=20`               |

Bindings and compatibility flags are still read from `wrangler.jsonc`.
Migrations are not applied automatically; run `npm run db:migrate:remote`
before merging a migration.

## 7. Point external services at the deployment

Replace `https://your-domain` with your Pages URL or custom domain.

| Service      | Setting                       | Value                                                                                                                                                                                                                                                              |
| ------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Stripe       | Webhook endpoint              | `https://your-domain/api/webhooks/stripe` with events `checkout.session.completed`, `invoice.payment_succeeded`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`. |
| Vapi         | Server URL                    | `https://your-domain/api/webhooks/vapi`. If you set `VAPI_SECRET`, enter the same value as the server URL secret.                                                                                                                                                  |
| Google Cloud | Authorized redirect URIs      | `https://your-domain/api/auth/callback/google` (sign-in) and `https://your-domain/api/oauth/google/callback` (Calendar).                                                                                                                                           |
| Google Cloud | Authorized JavaScript origins | `https://your-domain`                                                                                                                                                                                                                                              |

The `book_meeting` tool URL is stored in Vapi when the tool is created, so
agents created while `API_BASE_URL` had another value keep the old URL. To
update one, turn the booking tool off and on again in the agent's settings.

Integration details: [Stripe](integrations/stripe.md),
[Vapi](integrations/vapi.md), [Google](integrations/google.md).

## Checklist

- [ ] D1, KV and R2 created and their IDs in `wrangler.jsonc`
- [ ] Secrets set (at least `AUTH_SECRET`, `ENCRYPTION_KEY`, `AUTH_URL`,
      `NEXTAUTH_URL`, `API_BASE_URL`)
- [ ] `npm run db:migrate:remote` applied
- [ ] `npm run deploy` succeeded
- [ ] Stripe and Vapi webhooks and Google redirect URIs point at the new URL
- [ ] Sign up, create an agent and place a test call
