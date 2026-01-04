import { getRequestContext } from '@cloudflare/next-on-pages';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getPendingInvitationsByEmail } from '@/lib/team';

export const runtime = 'edge';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('🔍 Fetching pending invitations for:', session.user.email);

    // Get pending invitations for this email
    const pendingInvitations = await getPendingInvitationsByEmail(session.user.email);

    console.log('✅ Found pending invitations:', pendingInvitations.length);

    return NextResponse.json({
      success: true,
      pendingInvitations: pendingInvitations.map(invitation => ({
        id: invitation.id,
        owner_name: invitation.owner_name,
        owner_email: invitation.owner_email,
        invited_at: invitation.invited_at,
        expires_at: invitation.expires_at
      }))
    });

  } catch (error) {
    console.error('🚨 Error fetching pending invitations:', error);
    return NextResponse.json({
      error: 'Failed to fetch pending invitations',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 