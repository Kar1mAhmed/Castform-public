import { NextRequest } from 'next/server';
import { auth } from './auth';
import { hasAccountAccess } from './team';
import type { User } from 'next-auth';

export interface ActiveContext {
  type: 'personal' | 'team';
  userId: string;        // The actual logged-in user
  contextId: string;     // The account being accessed (user_id for queries)
  contextName: string;   // Display name for the context
  contextEmail: string;  // Email of the context account
}

export async function resolveActiveContext(request: NextRequest): Promise<ActiveContext> {
  // Get the authenticated session
  const session = await auth();

  console.log('🔍 Context resolution - session data:', {
    hasSession: !!session,
    hasUser: !!session?.user,
    userId: session?.user?.id,
    userEmail: session?.user?.email,
    userName: session?.user?.name
  });

  if (!session?.user?.id) {
    throw new Error('Unauthorized - no valid session');
  }

  // Get the context header - if not provided, default to personal
  const contextHeader = request.headers.get('x-active-context');
  
  console.log('🔍 Context header:', contextHeader || 'not-provided');

  // Handle personal context (default when no header is provided)
  if (!contextHeader || contextHeader === 'personal') {
    console.log('✅ Using personal context for user:', session.user.id);
    return {
      type: 'personal',
      userId: session.user.id,
      contextId: session.user.id,
      contextName: session.user.name || 'My Account',
      contextEmail: session.user.email || ''
    };
  }

  // Handle team context
  if (contextHeader.startsWith('team:')) {
    const ownerId = contextHeader.split(':')[1];

    if (!ownerId) {
      throw new Error('Invalid team context format');
    }

    // Verify user has access to this team account
    const hasAccess = await hasAccountAccess(session.user.id, ownerId);
    if (!hasAccess) {
      throw new Error('Unauthorized - no access to this team account');
    }

    // Get the owner's details for display
    const { getUserById } = await import('./user');
    const ownerUser = await getUserById(ownerId);

    if (!ownerUser) {
      throw new Error('Team owner not found');
    }

    return {
      type: 'team',
      userId: session.user.id,
      contextId: ownerId,
      contextName: `${ownerUser.name}'s Account`,
      contextEmail: ownerUser.email
    };
  }

  throw new Error('Invalid context format');
}

// Helper function to get context info without throwing errors
export async function getContextInfo(request: NextRequest): Promise<ActiveContext | null> {
  try {
    return await resolveActiveContext(request);
  } catch (error) {
    console.error('Failed to resolve context:', error);
    return null;
  }
}

/**
 * Helper function to get the effective user ID for database queries
 * Returns the owner's ID when in team context, user's ID when in personal context
 * This is the ID that should be used for all resource queries (agents, contacts, calls, etc.)
 */
export async function getEffectiveUserId(request: NextRequest): Promise<string> {
  const context = await resolveActiveContext(request);
  return context.contextId;
}

/**
 * Helper function to get both the actual user and effective user ID
 * Useful when you need to know who is making the request vs. whose resources to access
 */
export async function getUserContext(request: NextRequest): Promise<{
  actualUserId: string;    // The logged-in user making the request
  effectiveUserId: string; // The user whose resources should be accessed
  context: ActiveContext;  // Full context information
}> {
  const context = await resolveActiveContext(request);
  return {
    actualUserId: context.userId,
    effectiveUserId: context.contextId,
    context
  };
}
