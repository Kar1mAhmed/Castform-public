import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { removeTeamMember } from '@/lib/team';
import { z } from 'zod';

export const runtime = 'edge';

const removeSchema = z.object({
  memberId: z.string().min(1, 'Member ID is required'),
});

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { memberId } = removeSchema.parse(body);

    const success = await removeTeamMember(session.user.id, memberId);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Team member not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ 
      message: 'Team member removed successfully' 
    });
  } catch (error) {
    console.error('Failed to remove team member:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to remove team member' },
      { status: 500 }
    );
  }
}
