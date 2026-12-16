import { handle, ok, parseJson, requireContext } from '@/server/http';
import { bulkDeleteSchema, bulkImportSchema } from '@/server/validation/contact.schema';
import * as contactService from '@/server/services/contact.service';

export const runtime = 'edge';

/** Deletes selected contacts from one list. Responds `{ success, deletedCount }`. */
export const DELETE = handle(async (req) => {
  const { accountId } = await requireContext(req);
  const input = await parseJson(req, bulkDeleteSchema);
  return ok(await contactService.bulkDeleteContacts(accountId, input));
});

/**
 * Imports contacts (e.g. from CSV) into a list. Responds
 * `{ success, added, ignored, errors, ignoredContacts }`.
 */
export const POST = handle(async (req) => {
  const { accountId } = await requireContext(req);
  const input = await parseJson(req, bulkImportSchema);
  return ok(await contactService.bulkImportContacts(accountId, input));
});
