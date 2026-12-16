import { handle, ok, parseJson } from '@/server/http';
import { verifyWebhookRequest } from '@/server/integrations/vapi';
import { vapiWebhookSchema } from '@/server/validation/call.schema';
import * as callService from '@/server/services/call.service';

export const runtime = 'edge';

/** Vapi server URL: receives call status updates and end-of-call reports. */
export const POST = handle(async (req) => {
  verifyWebhookRequest(req.headers);
  const { message } = await parseJson(req, vapiWebhookSchema);
  return ok(await callService.handleVapiWebhook(message));
});
