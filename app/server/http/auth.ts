import type { NextRequest } from 'next/server';
import type { Session } from 'next-auth';
import { auth } from '@/server/auth';
import { resolveActiveContext, type ActiveContext } from '@/server/services/context.service';
import { ForbiddenError, UnauthorizedError } from './errors';

export interface RequestContext {
  /** The signed-in user making the request. */
  userId: string;
  /**
   * The account whose resources are being accessed: the user's own id in
   * personal context, or the team owner's id in team context. Use this for
   * every resource query (agents, contacts, calls, ...).
   */
  accountId: string;
  context: ActiveContext;
}

/** Returns the session, or throws 401 when the user is not signed in. */
export async function requireSession(): Promise<Session & { user: { id: string } }> {
  const session = await auth();
  if (!session?.user?.id) throw new UnauthorizedError();
  return session as Session & { user: { id: string } };
}

/**
 * Resolves who is calling and which account they act on (personal or team,
 * from the `x-active-context` header). Throws 401/403 as appropriate.
 */
export async function requireContext(req: NextRequest): Promise<RequestContext> {
  await requireSession();
  try {
    const context = await resolveActiveContext(req);
    return { userId: context.userId, accountId: context.contextId, context };
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('no valid session')) throw new UnauthorizedError();
    throw new ForbiddenError(message || 'No access to this account');
  }
}
