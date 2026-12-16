'use client';

import type { ContactInput } from '@/features/contacts/api';
import { ContactFormModal } from '@/features/contacts/components/ContactFormModal';

interface AddContactModalProps {
  show: boolean;
  isLoading: boolean;
  onClose: () => void;
  onAddContact: (contactData: ContactInput) => void;
  listName: string;
}

export default function AddContactModal({
  show,
  isLoading,
  onClose,
  onAddContact,
  listName,
}: AddContactModalProps) {
  return (
    <ContactFormModal
      open={show}
      onClose={onClose}
      title={`Add Contact to ${listName}`}
      submitLabel="Add Contact"
      pendingLabel="Adding..."
      isSubmitting={isLoading}
      onSubmit={onAddContact}
      resetOnSubmit
    />
  );
}
