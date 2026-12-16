import type { NextRequest } from 'next/server';
import type { Session } from 'next-auth';
import { auth } from '@/server/auth';
import { getUserById } from '@/server/services/user.service';
import { BadRequestError, ForbiddenError, UnauthorizedError } from '../http/errors';
import { logger } from '../logger';
import { hasAccountAccess } from './team.service';

/** Header the dashboard sends to pick the account it acts on: `personal` or `team:<ownerId>`. */
export const ACTIVE_CONTEXT_HEADER = 'x-active-context';

export interface ActiveContext {
  type: 'personal' | 'team';
  /** The signed-in user. */
  userId: string;
  /** The account being accessed; use it as the user id for resource queries. */
  contextId: string;
  /** Display name of the account. */
  contextName: string;
  /** Email of the account. */
  contextEmail: string;
}

type ContextUser = { id: string; name?: string | null; email?: string | null };

/**
 * Resolves the account a signed-in user acts on from the context header
 * value. Throws `ForbiddenError` when the user has no access to the
 * requested team account and `BadRequestError` for malformed values.
 */
export async function resolveContextForUser(user: ContextUser, headerValue: string | null): Promise<ActiveContext> {
  if (!headerValue || headerValue === 'personal') {
    return {
      type: 'personal',
      userId: user.id,
      contextId: user.id,
      contextName: user.name || 'My Account',
      contextEmail: user.email || '',
    };
  }

  if (!headerValue.startsWith('team:')) throw new BadRequestError('Invalid context format');

  const ownerId = headerValue.split(':')[1];
  if (!ownerId) throw new BadRequestError('Invalid team context format');

  if (!(await hasAccountAccess(user.id, ownerId))) {
    throw new ForbiddenError('Unauthorized - no access to this team account');
  }

  const owner = await getUserById(ownerId);
  if (!owner) throw new ForbiddenError('Team owner not found');

  return {
    type: 'team',
    userId: user.id,
    contextId: ownerId,
    contextName: `${owner.name}'s Account`,
    contextEmail: owner.email,
  };
}

/**
 * Resolves the active context for a request from the session and the
 * `x-active-context` header (personal when absent).
 */
export async function resolveActiveContext(request: NextRequest, session?: Session | null): Promise<ActiveContext> {
  const current = session === undefined ? await auth() : session;
  const user = current?.user;
  if (!user?.id) throw new UnauthorizedError('Unauthorized - no valid session');
  return resolveContextForUser({ ...user, id: user.id }, request.headers.get(ACTIVE_CONTEXT_HEADER));
}

/** Like `resolveActiveContext`, but returns null instead of throwing. */
export async function getContextInfo(request: NextRequest): Promise<ActiveContext | null> {
  try {
    return await resolveActiveContext(request);
  } catch (error) {
    logger.warn('Failed to resolve active context', error instanceof Error ? error.message : error);
    return null;
  }
}

/** The account id to use for resource queries (team owner in team context). */
export async function getEffectiveUserId(request: NextRequest): Promise<string> {
  return (await resolveActiveContext(request)).contextId;
}

/** Both the signed-in user and the account whose resources they access. */
export async function getUserContext(request: NextRequest): Promise<{
  actualUserId: string;
  effectiveUserId: string;
  context: ActiveContext;
}> {
  const context = await resolveActiveContext(request);
  return { actualUserId: context.userId, effectiveUserId: context.contextId, context };
}
