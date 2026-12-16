'use client';

import type { Contact } from '@/lib/types';
import { ContactFormModal } from '@/features/contacts/components/ContactFormModal';

interface EditContactModalProps {
  show: boolean;
  isLoading: boolean;
  onClose: () => void;
  onUpdateContact: (contactData: Contact) => void;
  contact: Contact | null;
}

export default function EditContactModal({
  show,
  isLoading,
  onClose,
  onUpdateContact,
  contact,
}: EditContactModalProps) {
  return (
    <ContactFormModal
      open={show && !!contact}
      onClose={onClose}
      title="Edit Contact"
      submitLabel="Save Changes"
      pendingLabel="Saving..."
      isSubmitting={isLoading}
      contact={contact}
      onSubmit={(input) => contact && onUpdateContact({ ...contact, ...input })}
    />
  );
}
