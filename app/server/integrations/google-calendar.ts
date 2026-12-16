import { getEnv } from '../env';
import { UpstreamError } from '../http/errors';

/**
 * Google OAuth 2.0 and Calendar API client. Only HTTP calls live here;
 * storing tokens is the calendar service's job.
 */

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';
const EVENTS_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=all';
const SCOPES = 'https://www.googleapis.com/auth/calendar email profile';

export interface GoogleTokens {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
}

export interface CalendarEventInput {
  summary: string;
  description: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  attendees?: { email: string }[];
}

/** A Google Calendar event resource as returned by the API. */
export type CalendarEvent = Record<string, unknown>;

export type InsertEventResult = { ok: true; event: CalendarEvent } | { ok: false; unauthorized: true };

function redirectUri(): string {
  return `${getEnv().NEXTAUTH_URL}/api/oauth/google/callback`;
}

/** URL of Google's consent screen for calendar access (offline, so we get a refresh token). */
export function buildAuthorizationUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: getEnv().GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    state,
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

async function readJson<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/** Exchanges an authorization code from the OAuth callback for tokens. */
export async function exchangeCodeForTokens(code: string): Promise<GoogleTokens> {
  const env = getEnv();
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri(),
      grant_type: 'authorization_code',
    }),
  });
  const body = await readJson<GoogleTokens & { error?: string }>(response);
  if (!response.ok || !body?.access_token) {
    throw new UpstreamError('Could not exchange code for tokens.', { status: response.status, error: body?.error });
  }
  return body;
}

/** The Google account's email address. */
export async function fetchAccountEmail(accessToken: string): Promise<string> {
  const response = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!response.ok) {
    throw new UpstreamError('Could not fetch user profile from Google.', { status: response.status });
  }
  const profile = await readJson<{ email?: string }>(response);
  if (!profile?.email) throw new UpstreamError('Could not retrieve user email from Google.');
  return profile.email;
}

/** Gets a new access token from a refresh token. */
export async function refreshAccessToken(refreshToken: string): Promise<{ access_token: string; expires_in: number }> {
  const env = getEnv();
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const body = await readJson<{ access_token?: string; expires_in?: number; error?: string }>(response);
  if (!response.ok || !body?.access_token) {
    throw new UpstreamError(`Failed to refresh token: ${body?.error ?? response.status}`);
  }
  return { access_token: body.access_token, expires_in: body.expires_in ?? 3600 };
}

/**
 * Creates an event on the primary calendar and emails attendees. Returns
 * `{ ok: false, unauthorized: true }` on 401 so the caller can refresh the
 * token and retry.
 */
export async function insertEvent(accessToken: string, event: CalendarEventInput): Promise<InsertEventResult> {
  const response = await fetch(EVENTS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
  });
  if (response.status === 401) return { ok: false, unauthorized: true };

  const body = await readJson<CalendarEvent>(response);
  if (!response.ok) {
    throw new UpstreamError(`Failed to create calendar event: ${JSON.stringify(body)}`, { status: response.status });
  }
  return { ok: true, event: body ?? {} };
}
