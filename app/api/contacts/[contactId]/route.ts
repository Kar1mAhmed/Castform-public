import { handle, ok, parseJson, requireContext } from '@/server/http';
import { updateContactSchema } from '@/server/validation/contact.schema';
import * as contactService from '@/server/services/contact.service';

export const runtime = 'edge';

type Params = { contactId: string };

export const PUT = handle<Params>(async (req, { params }) => {
  const { accountId } = await requireContext(req);
  const input = await parseJson(req, updateContactSchema);
  const { contactId } = await params;
  await contactService.updateContact(accountId, contactId, input);
  return ok({ success: true });
});

export const DELETE = handle<Params>(async (req, { params }) => {
  const { accountId } = await requireContext(req);
  const { contactId } = await params;
  await contactService.deleteContact(accountId, contactId);
  return ok({ success: true });
});
