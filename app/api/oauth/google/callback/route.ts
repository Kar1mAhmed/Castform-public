import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { logger } from '@/server/logger';
import * as calendarService from '@/server/services/calendar.service';

export const runtime = 'edge';

/** Google redirects here after the user grants calendar access. */
export async function GET(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;

  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');

  if (!userId || !state || state !== userId) {
    return new Response('Invalid state parameter. CSRF attack detected.', { status: 403 });
  }
  if (!code) {
    return new Response('Missing authorization code.', { status: 400 });
  }

  try {
    await calendarService.connectWithAuthorizationCode(userId, code);
  } catch (error) {
    logger.error('Google OAuth callback failed', error instanceof Error ? error.message : error);
    return new Response('An error occurred during the OAuth callback.', { status: 500 });
  }

  redirect('/calendar');
}
