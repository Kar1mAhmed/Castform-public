import { NextResponse, type NextRequest } from 'next/server';
import { auth } from '@/server/auth';
import { isActiveTeamMember } from '@/server/services/team.service';
import { logger } from '@/server/logger';

/** Pages that require a signed-in user. */
const PROTECTED_ROUTES = [
  '/dashboard',
  '/agents',
  '/billing',
  '/calendar',
  '/calls',
  '/contacts',
  '/teams',
  '/phone-number',
  '/profile',
];

/** Pages reachable without an active subscription. */
const BILLING_EXEMPT_ROUTES = ['/onboarding', '/profile', '/auth', '/api'];

const BILLING_SETUP_PATH = '/onboarding/billing-setup';

const startsWithAny = (pathname: string, prefixes: string[]) => prefixes.some((p) => pathname.startsWith(p));

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await auth();

  const isProtected = startsWithAny(pathname, PROTECTED_ROUTES);

  if (isProtected && !session) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  // Signed-in users without a subscription (and not covered by a team) go to billing setup.
  if (session && isProtected && !startsWithAny(pathname, BILLING_EXEMPT_ROUTES)) {
    try {
      const { user } = session;
      const hasActiveSubscription = user.subscription_status === 'active' && !!user.can_make_calls;
      if (!hasActiveSubscription && !pathname.startsWith(BILLING_SETUP_PATH)) {
        const isTeamMember = await isActiveTeamMember(user.id);
        if (!isTeamMember) {
          return NextResponse.redirect(new URL(BILLING_SETUP_PATH, req.url));
        }
      }
    } catch (error) {
      // Never block navigation because the billing check failed.
      logger.error('Billing check failed in middleware', error);
    }
  }

  if (pathname === '/' && session) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
