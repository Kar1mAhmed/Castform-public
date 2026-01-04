import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { acceptTeamInvitation, acceptPendingInvitation } from '@/lib/team';
import { z } from 'zod';

export const runtime = 'edge';

const acceptSchema = z.object({
  invitationId: z.string().min(1, 'Invitation ID is required'),
});

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id || !session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { invitationId } = acceptSchema.parse(body);

    console.log('🤝 Attempting to accept invitation:', invitationId, 'for user:', session.user.id);

    // Try accepting as regular team invitation first
    let success = await acceptTeamInvitation(invitationId, session.user.id);
    let ownerId: string | null = null;
    
    if (!success) {
      // If that fails, try accepting as pending invitation
      console.log('🔄 Trying as pending invitation...');
      
      // Get the pending invitation to find the owner ID
      const { getDatabase } = await import('@/lib/utils/database');
      const db = getDatabase();
      const pendingInvitation = await db
        .prepare('SELECT owner_id FROM PendingInvitations WHERE id = ? AND member_email = ?')
        .bind(invitationId, session.user.email)
        .first<{ owner_id: string }>();
      
      if (pendingInvitation) {
        ownerId = pendingInvitation.owner_id;
        success = await acceptPendingInvitation(invitationId, session.user.id, session.user.email);
      }
    } else {
      // Get owner ID from regular team invitation
      const { getDatabase } = await import('@/lib/utils/database');
      const db = getDatabase();
      const teamInvitation = await db
        .prepare('SELECT owner_id FROM Team WHERE id = ? AND member_id = ?')
        .bind(invitationId, session.user.id)
        .first<{ owner_id: string }>();
      
      if (teamInvitation) {
        ownerId = teamInvitation.owner_id;
      }
    }
    
    if (!success) {
      console.log('❌ No invitation found with ID:', invitationId);
      return NextResponse.json(
        { error: 'Invitation not found or expired' },
        { status: 404 }
      );
    }
    
    console.log('✅ Invitation accepted successfully:', invitationId, 'Owner ID:', ownerId);
    return NextResponse.json({ 
      success: true,
      ownerId: ownerId,
      message: 'Invitation accepted successfully' 
    });
  } catch (error) {
    console.error('Failed to accept team invitation:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to accept invitation' },
      { status: 500 }
    );
  }
}
