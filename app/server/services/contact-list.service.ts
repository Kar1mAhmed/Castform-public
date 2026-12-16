import { NotFoundError } from '@/server/http';
import * as contactListRepo from '@/server/db/repositories/contact-list.repository';
import type { ContactListInput } from '@/server/validation/contact.schema';
import type { ContactList } from '@/lib/types';

const LIST_NOT_FOUND = 'Contact list not found or access denied';

export function listContactLists(accountId: string): Promise<ContactList[]> {
  return contactListRepo.listByOwner(accountId);
}

/** Returns the list if `accountId` owns it, otherwise throws 404. */
export async function getOwnedList(accountId: string, listId: number | string): Promise<ContactList> {
  const list = await contactListRepo.findOwned(listId, accountId);
  if (!list) throw new NotFoundError(LIST_NOT_FOUND);
  return list;
}

export async function createContactList(accountId: string, input: ContactListInput): Promise<void> {
  await contactListRepo.create(accountId, input.name, input.description ?? '');
}

export async function updateContactList(accountId: string, listId: number, input: ContactListInput): Promise<void> {
  const changed = await contactListRepo.update(listId, accountId, input.name, input.description);
  if (changed === 0) throw new NotFoundError(LIST_NOT_FOUND);
}

export async function deleteContactList(accountId: string, listId: number): Promise<void> {
  await getOwnedList(accountId, listId);
  await contactListRepo.deleteWithContacts(listId, accountId);
}
