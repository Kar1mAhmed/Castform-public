# Google (sign-in, Calendar and Gemini)

One Google OAuth client serves two features:

- **Sign in with Google** through Auth.js (`app/lib/auth.ts`).
- **Google Calendar connection**, a separate OAuth flow that lets agents book
  meetings during calls.

Gemini, used for website summaries, has its own API key and is covered at the
end.

## Create the OAuth client

1. In the [Google Cloud Console](https://console.cloud.google.com/), create or
   pick a project.
2. **APIs & Services → Library**: enable the **Google Calendar API**.
3. **APIs & Services → OAuth consent screen**: configure the app. Add the
   scopes `openid`, `email`, `profile` and
   `https://www.googleapis.com/auth/calendar`. While the app is in _Testing_
   mode, add your Google account as a test user.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**,
   type _Web application_:

   | Field                         | Values                                            |
   | ----------------------------- | ------------------------------------------------- |
   | Authorized JavaScript origins | `http://localhost:3000`, `https://<your-domain>`  |
   | Authorized redirect URIs      | `http://localhost:3000/api/auth/callback/google`  |
   |                               | `http://localhost:3000/api/oauth/google/callback` |
   |                               | `https://<your-domain>/api/auth/callback/google`  |
   |                               | `https://<your-domain>/api/oauth/google/callback` |

5. Copy the client ID and secret into `GOOGLE_CLIENT_ID` and
   `GOOGLE_CLIENT_SECRET`.

Both redirect URIs are built from `NEXTAUTH_URL`, so it must match the URL in
the browser exactly (scheme, host and port).

## Sign in with Google

Auth.js handles the flow at `/api/auth/callback/google`. On first sign-in
Castform creates a `Users` row from the Google profile (with
`auth_provider = 'google'`) and a default contact list.

## Calendar connection

From **Calendar** in the dashboard, _Connect Google Calendar_ runs the server
action `connectGoogleCalendar()` in `app/actions/calendar.ts`:

1. Redirects to Google with scope `calendar email profile`,
   `access_type=offline` and `prompt=consent` (so a refresh token is issued).
2. Google redirects to `/api/oauth/google/callback`, which exchanges the code
   for tokens.
3. Tokens are encrypted with AES-256-GCM using `ENCRYPTION_KEY`
   (`app/lib/calendar/helpers.ts`) and stored in the `Calendar` table, one
   connection per account.
4. When an agent's `book_meeting` tool is called, `/api/book-meeting` loads
   and decrypts the tokens, refreshes the access token if needed, and creates
   a 30-minute event on the primary calendar with `sendUpdates=all`, so the
   attendee gets an invitation.

If `ENCRYPTION_KEY` changes, stored tokens can no longer be decrypted;
disconnect and reconnect the calendar.

## Gemini (website summaries)

When an agent has a website URL, the agent form calls `/api/summarize`,
which fetches the page and asks Gemini (`gemini-1.5-pro-latest` on the
Generative Language API) for a summary that is stored in
`Agents.website_summary` and added to the agent's knowledge.

1. Create a key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Set `GEMINI_API_KEY`.
