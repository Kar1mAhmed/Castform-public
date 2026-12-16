import { handle, ok, requireSession } from '@/server/http';
import { getSubscriptionState } from '@/server/services/user.service';

export const runtime = 'edge';

/**
 * Returns the user's current billing flags from the database. The session
 * callback re-reads the same fields, so the client just refetches its session.
 */
export const POST = handle(async () => {
  const session = await requireSession();
  const state = await getSubscriptionState(session.user.id);
  return ok({
    success: true,
    ...state,
    message: 'Session refreshed successfully',
  });
});
