import { NextResponse, type NextRequest } from 'next/server';
import { auth } from '@/server/auth';
import { logger } from '@/server/logger';
import * as calendarService from '@/server/services/calendar.service';

export const runtime = 'edge';

/** The state nonce is single-use: every outcome of the callback clears it. */
function clearState(response: NextResponse) {
  response.cookies.delete({ name: calendarService.OAUTH_STATE_COOKIE, path: '/api/oauth/google' });
  return response;
}

function text(body: string, status: number) {
  return clearState(new NextResponse(body, { status }));
}

/** Google redirects here after the user grants calendar access. */
export async function GET(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const expectedState = request.cookies.get(calendarService.OAUTH_STATE_COOKIE)?.value;

  if (!userId || !calendarService.isValidOAuthState(state, expectedState)) {
    return text('Invalid state parameter. CSRF attack detected.', 403);
  }
  if (!code) return text('Missing authorization code.', 400);

  try {
    await calendarService.connectWithAuthorizationCode(userId, code);
  } catch (error) {
    logger.error('Google OAuth callback failed', error instanceof Error ? error.message : error);
    return text('An error occurred during the OAuth callback.', 500);
  }

  return clearState(NextResponse.redirect(new URL('/calendar', request.url), 307));
}
