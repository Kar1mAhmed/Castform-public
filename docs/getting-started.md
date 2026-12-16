# Getting started

This guide takes you from a fresh clone to a running app on
`http://localhost:3000` in about five minutes. No third-party accounts are
needed for the basic app; each integration is switched on later by adding
its keys (see [configuration.md](configuration.md)).

## Prerequisites

- **Node.js 22.19 or newer** and **npm** (`node -v` to check).
- **Git**.
- macOS, Linux, or Windows. On Windows, read
  [the Windows section below](#windows-smart-app-control-blocks-wrangler)
  first: Smart App Control can block Wrangler's local runtime.

You do not need a Cloudflare account for local development. Wrangler, which
is a dev dependency, simulates D1, KV and R2 on disk under `.wrangler/`.

## One-command setup

```bash
git clone https://github.com/Kar1mAhmed/Castform-public.git castform
cd castform
npm run setup
npm run dev
```

`npm run setup` runs [`scripts/setup.mjs`](../scripts/setup.mjs), which:

1. checks that Node is 20 or newer;
2. runs `npm install` if `node_modules/` is missing;
3. creates `.dev.vars` from `.dev.vars.example` if it does not exist, and
   adds any keys that are new in the example;
4. fills `AUTH_SECRET` and `ENCRYPTION_KEY` with random values if they are
   empty;
5. applies the database migrations to the local D1 database;
6. lists which optional integrations still have empty keys.

It is safe to run again at any time: it never overwrites a value that is
already set in `.dev.vars`. Flags: `--skip-install`, `--skip-migrations`.

## Manual setup

The same steps by hand:

```bash
npm install
cp .dev.vars.example .dev.vars

# AUTH_SECRET: any long random string
npx auth secret            # or: openssl rand -base64 32
# ENCRYPTION_KEY: exactly 64 hex characters
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# paste both values into .dev.vars

npm run db:migrate:local   # creates the local D1 database in .wrangler/state
npm run dev
```

## How local development works

- `npm run dev` runs `next dev`. [`next.config.ts`](../next.config.ts) calls
  `setupDevPlatform()` from `@cloudflare/next-on-pages`, which starts
  Wrangler's local runtime and exposes the bindings declared in
  [`wrangler.jsonc`](../wrangler.jsonc) (`CASTFORM_DB`, `CASTFORM_KV`,
  `CASTFORM_R2`) plus the variables in `.dev.vars` to the app through
  `getRequestContext()`.
- Local data lives in `.wrangler/state/`. Delete that folder and run
  `npm run db:migrate:local` again to start from an empty database.
- The placeholder resource IDs in `wrangler.jsonc` are fine locally; they only
  matter when deploying (see [deployment.md](deployment.md)).

## First sign-in

1. Open `http://localhost:3000` and choose **Get Started**.
2. Sign up with a name, username and password (Google sign-in needs
   `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`).
3. The middleware sends accounts without an active subscription to
   `/onboarding/billing-setup`. Without Stripe configured you can mark your
   local user as subscribed instead:

   ```bash
   npx wrangler d1 execute castform-voice --local \
     --command "UPDATE Users SET subscription_status = 'active', can_make_calls = 1 WHERE username = 'your-username'"
   ```

   Reload the page; the session reads these fields from the database on
   every request.

## What works without keys

| Area                                         | Without keys                                           | Unlocked by                                |
| -------------------------------------------- | ------------------------------------------------------ | ------------------------------------------ |
| Sign up / sign in with username and password | Works                                                  | —                                          |
| Contacts, contact lists, CSV import          | Works                                                  | —                                          |
| Teams and organization settings              | Works (invitations are shown in-app; no email is sent) | —                                          |
| Organization logo upload                     | Works (local R2)                                       | —                                          |
| Creating agents, calls, phone numbers        | Fails at the Vapi request                              | `VAPI_PRIVATE_KEY`                         |
| Google sign-in, Calendar booking             | Unavailable                                            | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Website summaries for agents                 | Fails                                                  | `GEMINI_API_KEY`                           |
| Subscriptions and billing                    | Fails                                                  | `STRIPE_*`                                 |
| `/admin`                                     | Rejects every login                                    | `ADMIN_USERNAME`, `ADMIN_PASSWORD`         |

Vapi and Google need to call back into the app (webhooks, the
`book_meeting` tool, OAuth redirects). For local testing of those flows,
expose port 3000 with a tunnel such as `cloudflared tunnel --url
http://localhost:3000` and set `API_BASE_URL` to the tunnel URL. See
[integrations/vapi.md](integrations/vapi.md).

## Everyday commands

```bash
npm run dev               # dev server on :3000
npm run check             # typecheck + lint (run before every PR)
npm run db:migrate:local  # apply new migrations locally
npm run stripe:listen     # forward Stripe webhooks to localhost (needs the Stripe CLI)
```

The full list is in the [README](../README.md#scripts).

## Troubleshooting

### Windows: Smart App Control blocks Wrangler

**Symptoms.** `npm run db:migrate:local` or `npm run setup` fails with
`spawn UNKNOWN`, Windows shows _"An Application Control policy has blocked
this file"_ for `workerd.exe`, or `npm run dev` starts but every API route
fails because the `CASTFORM_DB` binding is missing.

**Cause.** Wrangler runs D1/KV/R2 locally through `workerd.exe`, an unsigned
binary downloaded into `node_modules`. Windows 11 **Smart App Control**
blocks it.

**Recommended fix: use WSL 2.**

1. In an administrator PowerShell: `wsl --install -d Ubuntu`, then restart
   if asked and create your Linux user.
2. In the Ubuntu shell, install Node 22+ (for example with
   [nvm](https://github.com/nvm-sh/nvm): `nvm install 22`).
3. Clone the repository **inside the Linux filesystem**, not under
   `/mnt/c` (file watching and installs are much slower and less reliable
   across the Windows boundary):

   ```bash
   mkdir -p ~/code && cd ~/code
   git clone https://github.com/Kar1mAhmed/Castform-public.git castform
   cd castform
   npm run setup
   npm run dev
   ```

4. Open `http://localhost:3000` in your Windows browser; WSL forwards the
   port. VS Code's _WSL_ extension (`code .` from the Ubuntu shell) edits
   the files in place.

**Alternative: turn Smart App Control off.** Windows Security → App &
browser control → Smart App Control settings → Off. Be aware that on many
Windows versions it **cannot be turned back on** without resetting or
reinstalling Windows, so prefer WSL 2.

### `Could not find Cloudflare environment`

The code called `getRequestContext()` outside a request, or the dev platform
did not start. Check the terminal for Wrangler errors above the Next.js
output (on Windows see the section above).

### `no such table: ...`

Migrations have not been applied to the local database. Run
`npm run db:migrate:local`.

### Sign-in loops back to the landing page

`AUTH_SECRET` is empty or `AUTH_URL` / `NEXTAUTH_URL` do not match the URL in
the browser (`http://localhost:3000` by default). Restart `npm run dev` after
editing `.dev.vars`.

### Google tokens fail to decrypt

`ENCRYPTION_KEY` changed after a calendar was connected, or it is not 64 hex
characters. Set a valid key and reconnect the calendar.
