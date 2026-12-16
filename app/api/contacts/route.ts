import { created, handle, ok, parseJson, requireContext } from '@/server/http';
import { createContactSchema } from '@/server/validation/contact.schema';
import * as contactService from '@/server/services/contact.service';
import * as contactListService from '@/server/services/contact-list.service';
import { withEligibilityErrors } from '@/server/services/call-eligibility';

export const runtime = 'edge';

/**
 * GET /api/contacts            -> the account's contact lists
 * GET /api/contacts?listId=123 -> contacts in that list
 */
export const GET = handle(async (req) => {
  const { accountId } = await requireContext(req);
  const listId = req.nextUrl.searchParams.get('listId');

  if (listId) return ok(await contactService.listContacts(accountId, listId));
  return ok(await contactListService.listContactLists(accountId));
});

export const POST = handle(
  withEligibilityErrors(async (req) => {
    const { accountId } = await requireContext(req);
    const input = await parseJson(req, createContactSchema);
    await contactService.createContact(accountId, input);
    return created({ success: true });
  }),
);
