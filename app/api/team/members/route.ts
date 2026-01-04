import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTeamMembers } from '@/lib/team';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const members = await getTeamMembers(session.user.id);
    
    return NextResponse.json({ members });
  } catch (error) {
    console.error('Failed to get team members:', error);
    return NextResponse.json(
      { error: 'Failed to get team members' },
      { status: 500 }
    );
  }
}
