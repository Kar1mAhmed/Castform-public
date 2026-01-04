import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getUserInvitations } from '@/lib/team';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const invitations = await getUserInvitations(session.user.id);
    
    return NextResponse.json({ invitations });
  } catch (error) {
    console.error('Failed to get user invitations:', error);
    return NextResponse.json(
      { error: 'Failed to get invitations' },
      { status: 500 }
    );
  }
}
