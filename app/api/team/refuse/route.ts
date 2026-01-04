import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { refuseTeamInvitation } from '@/lib/team';
import { z } from 'zod';

export const runtime = 'edge';

const refuseSchema = z.object({
  invitationId: z.string().min(1, 'Invitation ID is required'),
});

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { invitationId } = refuseSchema.parse(body);

    const success = await refuseTeamInvitation(invitationId, session.user.id);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Invitation not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ 
      message: 'Invitation refused successfully' 
    });
  } catch (error) {
    console.error('Failed to refuse team invitation:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to refuse invitation' },
      { status: 500 }
    );
  }
}
