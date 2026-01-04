import { auth } from "./app/lib/auth"
import { NextResponse, NextRequest } from 'next/server'
import { isActiveTeamMember } from "./app/lib/team"

export async function middleware(req: NextRequest) {
  console.log('🛡️ Middleware check: ', {
    pathname: req.nextUrl.pathname,
  });

  // Get the session using Auth.js
  const session = await auth()

  console.log('🔍 Session check:', {
    hasSession: !!session,
    userEmail: session?.user?.email || 'none'
  });

  // Define protected routes that require authentication
  const protectedRoutes = [
    '/dashboard',
    '/agents',
    '/billing',
    '/calendar',
    '/calls',
    '/contacts',
    '/teams',
    '/phone-number',
    '/profile'
  ];

  // Define routes that don't require billing setup
  const billingExemptRoutes = [
    '/onboarding',
    '/profile',
    '/auth',
    '/api'
  ];

  // Check if current path is a protected route
  const isProtectedRoute = protectedRoutes.some(route =>
    req.nextUrl.pathname.startsWith(route)
  );

  const isBillingExempt = billingExemptRoutes.some(route =>
    req.nextUrl.pathname.startsWith(route)
  );

  // If it's a protected route and user is not authenticated
  if (isProtectedRoute && !session) {
    console.log('🚫 Access denied: redirecting to landing page from', req.nextUrl.pathname);
    return NextResponse.redirect(new URL('/', req.url));
  }

  // If user is authenticated, check billing status for non-exempt routes
  if (session && isProtectedRoute && !isBillingExempt) {
    try {
      // Check if user needs billing onboarding
      const user = session.user as any;
      const hasActiveSubscription = user.subscription_status === 'active' && user.can_make_calls;
      
      // If no active subscription, check if user is a team member with billing coverage
      if (!hasActiveSubscription) {
        const isTeamMember = await isActiveTeamMember(session.user.id);
        
        // If not a team member and not accessing onboarding, redirect to billing setup
        if (!isTeamMember && !req.nextUrl.pathname.startsWith('/onboarding/billing-setup')) {
          console.log('💳 User needs billing setup: redirecting to onboarding from', req.nextUrl.pathname);
          return NextResponse.redirect(new URL('/onboarding/billing-setup', req.url));
        } else if (isTeamMember) {
          console.log('✅ User has team billing coverage, allowing access to', req.nextUrl.pathname);
        }
      }
    } catch (error) {
      console.error('⚠️ Error checking billing status in middleware:', error);
      // Don't block access if billing check fails
    }
  }

  // If user is authenticated and trying to access landing page, redirect to dashboard
  if (req.nextUrl.pathname === '/' && session) {
    console.log('✅ Authenticated user accessing landing page: redirecting to dashboard');
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  // Allow the request to continue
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
} 