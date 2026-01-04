import { NextRequest, NextResponse } from 'next/server';
import { resolveActiveContext } from '@/lib/context';
import { getAccessibleAccounts } from '@/lib/team';
import { auth } from '@/lib/auth';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    // Get session info
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Resolve the active context
    const context = await resolveActiveContext(request);
    
    // Get all accessible accounts for reference
    const accessibleAccounts = await getAccessibleAccounts(session.user.id);
    
    // Return comprehensive context information
    return NextResponse.json({
      message: 'Context resolution successful',
      session: {
        userId: session.user.id,
        userName: session.user.name,
        userEmail: session.user.email
      },
      activeContext: {
        type: context.type,
        userId: context.userId,
        contextId: context.contextId,
        contextName: context.contextName,
        contextEmail: context.contextEmail,
        isTeamMode: context.type === 'team',
        isPersonalMode: context.type === 'personal'
      },
      accessibleAccounts: accessibleAccounts.map(account => ({
        id: account.id,
        name: account.name,
        email: account.email,
        isOwner: account.isOwner,
        contextValue: account.isOwner ? 'personal' : `team:${account.id}`
      })),
      requestInfo: {
        contextHeader: request.headers.get('x-active-context') || 'not-provided',
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Context test endpoint error:', error);
    
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 400 });
  }
}
