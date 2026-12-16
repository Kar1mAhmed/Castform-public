import type { CalendarConnection } from '@/lib/types';
import { decryptSecret, encryptSecret } from '../crypto';
import { getEnv } from '../env';
import * as connectionRepo from '../db/repositories/calendar-connection.repository';
import * as google from '../integrations/google-calendar';
import { BadRequestError, UnauthorizedError, UpstreamError } from '../http/errors';
import { logger } from '../logger';

/** Length of meetings booked by the voice agent. */
export const MEETING_DURATION_MS = 30 * 60 * 1000;

// ---------------------------------------------------------------------------
// Connections (tokens are encrypted at rest and decrypted on read)
// ---------------------------------------------------------------------------

async function toRow(connection: CalendarConnection): Promise<connectionRepo.CalendarConnectionInput> {
  return {
    user_id: connection.user_id,
    email: connection.account_email,
    access_token: await encryptSecret(connection.access_token),
    refresh_token: await encryptSecret(connection.refresh_token),
    provider: connection.provider,
    expires_at: connection.expires_at,
    connected_at: connection.connected_at,
    bookings_count: connection.bookings_count || 0,
  };
}

export async function getCalendarConnection(userId: string): Promise<CalendarConnection | null> {
  const row = await connectionRepo.findByUserId(userId);
  if (!row) return null;
  return {
    id: row.id,
    account_email: row.email,
    user_id: row.user_id,
    access_token: await decryptSecret(row.access_token),
    refresh_token: await decryptSecret(row.refresh_token),
    provider: row.provider as CalendarConnection['provider'],
    expires_at: row.expires_at,
    connected_at: row.connected_at,
    bookings_count: row.bookings_count || 0,
  };
}

export async function createCalendarConnection(connection: CalendarConnection): Promise<void> {
  await connectionRepo.insert(await toRow(connection));
  logger.info('Calendar connection created', { userId: connection.user_id });
}

export async function updateCalendarConnection(userId: string, connection: CalendarConnection): Promise<void> {
  await connectionRepo.update(await toRow({ ...connection, user_id: userId }));
}

export async function deleteCalendarConnection(userId: string): Promise<void> {
  await connectionRepo.deleteByUserId(userId);
  logger.info('Calendar connection deleted', { userId });
}

// ---------------------------------------------------------------------------
// OAuth
// ---------------------------------------------------------------------------

/** Cookie that carries the OAuth `state` nonce between the connect action and the callback. */
export const OAUTH_STATE_COOKIE = 'gcal_oauth_state';
export const OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60;

/** A random, single-use OAuth `state` value (128 bits, hex). */
export function createOAuthState(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compares the state Google echoed back with the one stored in the user's cookie, in constant time. */
export function isValidOAuthState(returned: string | null, expected: string | undefined): boolean {
  return safeEqual(returned, expected);
}

/** Constant-time string comparison; false when either side is missing. */
function safeEqual(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** URL to send the user to so they can grant calendar access. */
export function getAuthorizationUrl(state: string): string {
  return google.buildAuthorizationUrl(state);
}

/** Completes the OAuth flow: exchanges the code and creates or updates the user's connection. */
export async function connectWithAuthorizationCode(userId: string, code: string): Promise<void> {
  const tokens = await google.exchangeCodeForTokens(code);
  const accountEmail = await google.fetchAccountEmail(tokens.access_token);
  const existing = await getCalendarConnection(userId);

  // Google only returns a refresh token on some consents; keep the stored one otherwise.
  const refreshToken = tokens.refresh_token || existing?.refresh_token;
  if (!refreshToken) {
    throw new UpstreamError('Google did not return a refresh token. Remove Castform from your Google account permissions and connect again.');
  }

  const connection: CalendarConnection = {
    user_id: userId,
    provider: 'google',
    account_email: accountEmail,
    access_token: tokens.access_token,
    refresh_token: refreshToken,
    expires_at: Date.now() + tokens.expires_in * 1000,
    connected_at: existing?.connected_at || Date.now(),
    bookings_count: existing?.bookings_count || 0,
  };

  if (existing) {
    await updateCalendarConnection(userId, connection);
  } else {
    await createCalendarConnection(connection);
  }
}

// ---------------------------------------------------------------------------
// Booking
// ---------------------------------------------------------------------------

export interface BookingInput {
  summary: string;
  description: string;
  startTime: Date;
  endTime: Date;
  attendees?: { email: string }[];
  timeZone?: string;
}

async function requireGoogleConnection(userId: string): Promise<CalendarConnection> {
  const connection = await getCalendarConnection(userId);
  if (!connection || connection.provider !== 'google') {
    throw new BadRequestError('No Google Calendar connection found or is not a Google provider.');
  }
  return connection;
}

/** Inserts the event, refreshing the access token once if Google rejects it. */
async function insertEventWithRefresh(
  userId: string,
  connection: CalendarConnection,
  event: google.CalendarEventInput,
): Promise<{ event: google.CalendarEvent; connection: CalendarConnection }> {
  const first = await google.insertEvent(connection.access_token, event);
  if (first.ok) return { event: first.event, connection };

  logger.debug('Google access token rejected, refreshing', { userId });
  const refreshed = await google.refreshAccessToken(connection.refresh_token);
  const current: CalendarConnection = {
    ...connection,
    access_token: refreshed.access_token,
    expires_at: Date.now() + refreshed.expires_in * 1000,
  };
  await updateCalendarConnection(userId, current);

  const retry = await google.insertEvent(current.access_token, event);
  if (!retry.ok) throw new UpstreamError('Google Calendar rejected the refreshed access token.');
  return { event: retry.event, connection: current };
}

/** Creates an event on the user's connected Google Calendar and counts the booking. */
export async function createCalendarEvent(userId: string, input: BookingInput): Promise<google.CalendarEvent> {
  const connection = await requireGoogleConnection(userId);
  const timeZone = input.timeZone ?? 'UTC';

  const event: google.CalendarEventInput = {
    summary: input.summary,
    description: input.description,
    start: { dateTime: input.startTime.toISOString(), timeZone },
    end: { dateTime: input.endTime.toISOString(), timeZone },
  };
  if (input.attendees) event.attendees = input.attendees;

  const result = await insertEventWithRefresh(userId, connection, event);
  await updateCalendarConnection(userId, {
    ...result.connection,
    bookings_count: (result.connection.bookings_count || 0) + 1,
  });
  logger.info('Calendar event created', { userId });
  return result.event;
}

/** Header Vapi sends with the server secret on tool and webhook requests. */
export const VAPI_SECRET_HEADER = 'x-vapi-secret';

/**
 * Authenticates a booking request from Vapi by comparing the
 * `x-vapi-secret` header with `VAPI_SECRET` in constant time. When the
 * secret is not configured the request is allowed and a warning is logged.
 */
export function verifyVapiSecret(provided: string | null): void {
  const expected = getEnv().VAPI_SECRET;
  if (!expected) {
    logger.warn('VAPI_SECRET is not set; /api/book-meeting accepts unauthenticated requests');
    return;
  }
  if (!safeEqual(provided, expected)) throw new UnauthorizedError('Invalid Vapi secret');
}

/** Books a meeting requested by the voice agent's `bookMeeting` tool. */
export async function bookMeeting(
  userId: string,
  input: { dateTime: string; attendeeEmail: string; description: string },
): Promise<{ startTime: Date; event: google.CalendarEvent }> {
  const startTime = new Date(input.dateTime);
  const event = await createCalendarEvent(userId, {
    summary: input.description,
    description: `Meeting with ${input.attendeeEmail}, booked by Castform AI.`,
    startTime,
    endTime: new Date(startTime.getTime() + MEETING_DURATION_MS),
    attendees: [{ email: input.attendeeEmail }],
  });
  return { startTime, event };
}

/** A 15-minute test event tomorrow at 10:00 (server time). */
export async function createTestBooking(userId: string): Promise<google.CalendarEvent> {
  const startTime = new Date();
  startTime.setDate(startTime.getDate() + 1);
  startTime.setHours(10, 0, 0, 0);
  return createCalendarEvent(userId, {
    summary: 'Castform AI Test Booking',
    description: 'This is a test event created by your Castform AI agent.',
    startTime,
    endTime: new Date(startTime.getTime() + 15 * 60 * 1000),
  });
}
