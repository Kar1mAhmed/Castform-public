'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api-client';
import type { Contact } from '@/lib/types';
import { contactsApi, type ContactInput } from '../api';

/**
 * Contact create / update / delete for one list, with toast feedback.
 * Each action resolves `true` on success so callers can close their modal.
 */
export function useContactMutations(listId: number | null, onChanged: () => void) {
  const [isSaving, setIsSaving] = useState(false);

  async function run(action: () => Promise<string>, fallbackError: string): Promise<boolean> {
    setIsSaving(true);
    try {
      toast.success(await action());
      onChanged();
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, fallbackError));
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  const addContact = (input: ContactInput) => {
    if (listId === null) {
      toast.error('No contact list selected.');
      return Promise.resolve(false);
    }
    return run(async () => {
      await contactsApi.create(listId, input);
      return 'Contact added successfully!';
    }, 'Failed to add contact');
  };

  const updateContact = (contact: Contact) =>
    run(async () => {
      await contactsApi.update(contact);
      return 'Contact updated successfully!';
    }, 'Failed to update contact.');

  const deleteContact = (contact: Contact) =>
    run(async () => {
      await contactsApi.remove(contact.id);
      return 'Contact deleted successfully!';
    }, 'Failed to delete contact.');

  const deleteContacts = (contactIds: string[]) => {
    if (listId === null) return Promise.resolve(false);
    return run(async () => {
      const result = await contactsApi.bulkDelete(contactIds, listId);
      if (!result.success || typeof result.deletedCount !== 'number') {
        throw new Error(result.error || 'Failed to delete contacts');
      }
      return `${result.deletedCount} contacts deleted successfully.`;
    }, 'Failed to delete contacts');
  };

  return { isSaving, addContact, updateContact, deleteContact, deleteContacts };
}
