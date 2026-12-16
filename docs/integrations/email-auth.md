# Username/password auth and email (Resend)

Castform supports two sign-in methods, both through Auth.js v5
(`app/lib/auth.ts`, JWT sessions): Google (see [google.md](google.md)) and
username + password, described here. This page also covers the state of
transactional email.

## Username and password

| Piece | Where |
| --- | --- |
| Sign-up form | `AuthModal` in `app/components/auth/`, opened from the landing page |
| Sign-up API | `POST /api/auth/signup`: `name` (1–100 chars), `username` (3–50 chars), `password` (8+ chars), validated with zod |
| Sign-in | Auth.js `Credentials` provider: looks the user up by `username` and verifies the password |
| Hashing | `app/lib/password.ts`: PBKDF2 via Web Crypto, 100,000 iterations, random salt |
| Schema | `011_add_credentials_auth.sql` (`password_hash`, `auth_provider`, token columns), `014_add_username_auth.sql` (`username`) |

Accounts created this way have `auth_provider = 'credentials'`. A username
can only sign in with a password if the account was created with one; Google
accounts cannot sign in with the credentials provider.

No extra configuration is needed beyond `AUTH_SECRET` and the URL variables
in [configuration.md](../configuration.md).

## Email verification and password reset (not implemented)

Parts of these flows exist but they are not wired together:

- `app/lib/email.ts` has `sendVerificationEmail()` and
  `sendPasswordResetEmail()` templates with links to `/verify-email` and
  `/reset-password` (built from `NEXTAUTH_URL`).
- The `/verify-email` and `/reset-password` pages exist and call
  `/api/auth/verify-email` and `/api/auth/reset-password`, but those routes do
  not exist, and nothing calls the send functions.
- Sign-up does not require email verification.

Treat these as unfinished; the pages currently fail.

## Sending email with Resend

`sendEmail()` in `app/lib/email.ts` does not send anything yet: in development
it logs the recipient and subject to the terminal, and elsewhere it logs
"Email sending simulated". A commented-out Resend implementation is in the
same function.

To finish the integration:

1. Create an account at [resend.com](https://resend.com) and verify a sending
   domain.
2. Create an API key and set `RESEND_API_KEY`.
3. Implement the Resend client in `app/server/integrations/` (the planned
   home for it), call `POST https://api.resend.com/emails` with a `from`
   address on your verified domain, and make `sendEmail()` use it.

Team invitations do not send email at present: invited users see the
invitation in the app (`Team` / `PendingInvitations` tables).
