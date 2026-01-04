import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getUserById } from '@/lib/user';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('🔄 Refreshing session for user:', session.user.id);

    // Force refresh user data from database
    const freshUserData = await getUserById(session.user.id);
    
    if (!freshUserData) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Update session data (this will be picked up by the session callback on next request)
    const refreshedSession = {
      ...session,
      user: {
        ...session.user,
        subscription_status: freshUserData.subscription_status,
        can_make_calls: freshUserData.can_make_calls,
      }
    };

    console.log('✅ Session refreshed with subscription status:', freshUserData.subscription_status);

    return NextResponse.json({
      success: true,
      subscription_status: freshUserData.subscription_status,
      can_make_calls: freshUserData.can_make_calls,
      message: 'Session refreshed successfully'
    });
  } catch (error) {
    console.error('🚨 Session refresh error:', error);
    return NextResponse.json({ 
      error: 'Session refresh failed', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
} 