import { created, handle, parseJson, requireContext } from '@/server/http';
import { contactListSchema } from '@/server/validation/contact.schema';
import * as contactListService from '@/server/services/contact-list.service';

export const runtime = 'edge';

/** Creates a contact list. The UI refetches lists afterwards via GET /api/contacts. */
export const POST = handle(async (req) => {
  const { accountId } = await requireContext(req);
  const input = await parseJson(req, contactListSchema);
  await contactListService.createContactList(accountId, input);
  return created({ success: true });
});
