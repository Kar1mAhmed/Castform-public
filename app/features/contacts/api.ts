import { apiRequest } from '@/lib/api-client';
import type { Contact, ContactList } from '@/lib/types';

/** Body of `POST /api/contacts` (without the list id, which the caller adds). */
export interface ContactInput {
  name: string;
  phone_number: string;
  email: string | null;
  info: string;
}

/** A contact row parsed from a CSV file for `POST /api/contacts/bulk`. */
export interface ImportedContact {
  name: string;
  phone_number: string;
  email?: string;
  info?: string;
}

export interface ImportResult {
  success: boolean;
  added: number;
  ignored: number;
  errors: string[];
  ignoredContacts: Array<{ name: string; reason: string }>;
}

export interface BulkDeleteResult {
  success: boolean;
  deletedCount: number;
  error?: string;
}

export const contactListsApi = {
  /** `GET /api/contacts` (no `listId`) returns the user's contact lists. */
  list: () =>
    apiRequest<ContactList[]>('/api/contacts', { errorMessage: 'Failed to fetch contact lists' }),
};

export const contactsApi = {
  /** `GET /api/contacts?listId=` */
  list: (listId: number) =>
    apiRequest<Contact[]>(`/api/contacts?listId=${listId}`, {
      errorMessage: 'Failed to fetch contacts',
    }),

  /** `POST /api/contacts` */
  create: (listId: number, input: ContactInput) =>
    apiRequest<unknown>('/api/contacts', {
      method: 'POST',
      json: { ...input, list_id: listId },
      errorMessage: 'Failed to add contact',
    }),

  /** `PUT /api/contacts/:id` */
  update: (contact: Contact) =>
    apiRequest<unknown>(`/api/contacts/${contact.id}`, {
      method: 'PUT',
      json: contact,
      errorMessage: 'Failed to update contact',
    }),

  /** `DELETE /api/contacts/:id` */
  remove: (contactId: string) =>
    apiRequest<unknown>(`/api/contacts/${contactId}`, {
      method: 'DELETE',
      errorMessage: 'Failed to delete contact',
    }),

  /** `DELETE /api/contacts/bulk` */
  bulkDelete: (contactIds: string[], contactListId: number) =>
    apiRequest<BulkDeleteResult>('/api/contacts/bulk', {
      method: 'DELETE',
      json: { contactIds, contactListId },
      errorMessage: 'Failed to delete contacts',
    }),

  /** `POST /api/contacts/bulk` — CSV import. */
  bulkImport: (listId: number, contacts: ImportedContact[]) =>
    apiRequest<ImportResult>('/api/contacts/bulk', {
      method: 'POST',
      json: { contacts, list_id: listId.toString() },
      errorMessage: 'An unknown error occurred',
    }),
};
