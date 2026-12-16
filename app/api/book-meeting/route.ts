import { revalidatePath } from 'next/cache';
import { handle, ok, parseJson, parseQuery } from '@/server/http';
import { bookMeetingQuerySchema, bookMeetingSchema } from '@/server/validation/calendar.schema';
import * as calendarService from '@/server/services/calendar.service';
import { verifyWebhookRequest } from '@/server/integrations/vapi';

export const runtime = 'edge';

/**
 * Called by the Vapi `bookMeeting` tool configured on booking agents
 * (see app/server/services/agent-prompt.ts) with the account's user id in the query.
 * Requests must carry the `x-vapi-secret` header when VAPI_SECRET is set.
 */
export const POST = handle(async (req) => {
  verifyWebhookRequest(req.headers);
  const { userId } = parseQuery(req, bookMeetingQuerySchema);
  const input = await parseJson(req, bookMeetingSchema);

  const { startTime, event } = await calendarService.bookMeeting(userId, input);
  revalidatePath('/calendar');

  return ok(
    { message: `Your meeting has been successfully booked for ${startTime.toLocaleString()}`, event },
    { status: 201 },
  );
});
