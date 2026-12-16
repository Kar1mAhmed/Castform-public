import { BadRequestError, handle, ok, parseJson, requireContext } from '@/server/http';
import { contactListSchema, listIdSchema } from '@/server/validation/contact.schema';
import * as contactListService from '@/server/services/contact-list.service';

export const runtime = 'edge';

type Params = { listId: string };

function parseListId(raw: string): number {
  const result = listIdSchema.safeParse(raw);
  if (!result.success) throw new BadRequestError('Invalid List ID');
  return result.data;
}

export const DELETE = handle<Params>(async (req, { params }) => {
  const { accountId } = await requireContext(req);
  const listId = parseListId((await params).listId);
  await contactListService.deleteContactList(accountId, listId);
  return ok({ success: true });
});

export const PUT = handle<Params>(async (req, { params }) => {
  const { accountId } = await requireContext(req);
  const listId = parseListId((await params).listId);
  const input = await parseJson(req, contactListSchema);
  await contactListService.updateContactList(accountId, listId, input);
  return ok({ success: true });
});
