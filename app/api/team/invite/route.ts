import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getEffectiveUserId } from '@/lib/context';
import { sendTeamInvitation } from '@/lib/team';
import { z } from 'zod';

export const runtime = 'edge';

const inviteSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { email } = inviteSchema.parse(body);

    // Prevent self-invitation
    if (email === session.user.email) {
      return NextResponse.json(
        { error: 'Cannot invite yourself' },
        { status: 400 }
      );
    }

    const effectiveUserId = await getEffectiveUserId(request);
    
    // Only allow invitations from personal accounts (team owners)
    if (effectiveUserId !== session.user.id) {
      return NextResponse.json(
        { error: 'Only team owners can send invitations' },
        { status: 403 }
      );
    }

    const invitation = await sendTeamInvitation(session?.user?.id, email);
    
    return NextResponse.json({ 
      message: 'Invitation sent successfully',
      invitation 
    });
  } catch (error) {
    console.error('Failed to send team invitation:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to send invitation' },
      { status: 500 }
    );
  }
}
