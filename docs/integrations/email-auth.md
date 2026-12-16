# Username/password auth and email (Resend)

Castform supports two sign-in methods, both through Auth.js v5
(`app/lib/auth.ts`, JWT sessions): Google (see [google.md](google.md)) and
username + password, described here. This page also covers the state of
transactional email (Resend).

## Username and password

| Piece        | Where                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Sign-up form | `AuthModal` in `app/components/auth/`, opened from the landing page                                                        |
| Sign-up API  | `POST /api/auth/signup`: `name` (1–100 chars), `username` (3–50 chars), `password` (8+ chars), validated with zod          |
| Sign-in      | Auth.js `Credentials` provider: looks the user up by `username` and verifies the password                                  |
| Hashing      | `app/server/auth/password.ts` (formerly `app/lib/password.ts`): PBKDF2 via Web Crypto, 100,000 iterations, random salt     |
| Schema       | `011_add_credentials_auth.sql` (`password_hash`, `auth_provider`, token columns), `014_add_username_auth.sql` (`username`) |

Accounts created this way have `auth_provider = 'credentials'`. A username
can only sign in with a password if the account was created with one; Google
accounts cannot sign in with the credentials provider.

No extra configuration is needed beyond `AUTH_SECRET` and the URL variables
in [configuration.md](../configuration.md).

## Email verification and password reset (not available)

There are no backend routes for email verification or password reset; the
feature was removed. Sign-up does not require a verified email, and users
cannot reset a forgotten password themselves. Leftovers of the old flow
(the `/verify-email` and `/reset-password` pages and the email templates)
do not work and should not be linked to.

## Sending email with Resend

Transactional email goes through `sendEmail()` in
`app/server/integrations/resend.ts`, which calls the
[Resend API](https://resend.com/docs/api-reference).

- **Without `RESEND_API_KEY`** emails are only logged, not sent, and the
  call reports success so flows keep working in development.
- **With `RESEND_API_KEY`** emails are sent from `EMAIL_FROM`.

Setup:

1. Create an account at [resend.com](https://resend.com) and verify a sending
   domain (Domains → Add domain, then add the DNS records it shows).
2. Create an API key and set `RESEND_API_KEY`.
3. Set `EMAIL_FROM` to an address on that domain, for example
   `Castform <noreply@your-domain>`. If it is unset, a built-in default
   sender is used, which Resend will reject unless that domain is verified in
   your account.

Team invitations do not send email at present: invited users see the
invitation in the app (`Team` / `PendingInvitations` tables).
