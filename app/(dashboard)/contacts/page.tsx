'use client';

import { useEffect, useMemo, useState } from 'react';
import { ListPlus } from 'lucide-react';
import ContactsTable from '@/components/contacts/ContactsTable';
import AddContactModal from '@/components/contacts/AddContactModal';
import EditContactModal from '@/components/contacts/EditContactModal';
import CallHistoryModal from '@/components/contacts/CallHistoryModal';
import CsvImportModal from '@/components/contacts/CsvImportModal';
import BatchCallModal from '@/components/contacts/BatchCallModal';
import AgentSelectionModal from '@/components/dashboard/AgentSelectionModal';
import type { Contact } from '@/lib/types';
import type { ContactInput } from '@/features/contacts/api';
import { useContactLists, useContacts } from '@/features/contacts/hooks/useContacts';
import { useContactMutations } from '@/features/contacts/hooks/useContactMutations';
import { useStartCall } from '@/features/calls/hooks/useStartCall';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  ListSkeleton,
  PageHeader,
} from '@/features/shared/ui';

export const runtime = 'edge';

function matchesSearch(contact: Contact, term: string) {
  const search = term.toLowerCase();
  return [contact.name, contact.email, contact.phone_number, contact.info].some((value) =>
    value?.toLowerCase().includes(search),
  );
}

/** Which modal is open; only one at a time. */
type ActiveModal =
  | { type: 'add' }
  | { type: 'edit'; contact: Contact }
  | { type: 'delete'; contact: Contact }
  | { type: 'bulk-delete' }
  | { type: 'import' }
  | { type: 'history'; contact: Contact }
  | { type: 'call'; contact: Contact }
  | { type: 'batch-call' }
  | null;

export default function ContactsPage() {
  const lists = useContactLists();
  const [selectedListId, setSelectedListId] = useState<number | null>(null);
  const contacts = useContacts(selectedListId);
  const { isSaving, addContact, updateContact, deleteContact, deleteContacts } =
    useContactMutations(selectedListId, () => void contacts.reload());
  const { startCall, isStarting } = useStartCall();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modal, setModal] = useState<ActiveModal>(null);
  const closeModal = () => setModal(null);

  // Select the first list once the lists are loaded.
  useEffect(() => {
    if (selectedListId === null && typeof lists.lists[0]?.id === 'number') {
      setSelectedListId(lists.lists[0].id);
    }
  }, [lists.lists, selectedListId]);

  const selectedList = lists.lists.find((list) => list.id === selectedListId);

  const filteredContacts = useMemo(() => {
    const inList = contacts.contacts.filter((contact) => contact.list_id === selectedListId);
    return searchTerm ? inList.filter((contact) => matchesSearch(contact, searchTerm)) : inList;
  }, [contacts.contacts, selectedListId, searchTerm]);

  const selectedContacts = useMemo(
    () => filteredContacts.filter((contact) => selectedIds.includes(contact.id)),
    [filteredContacts, selectedIds],
  );

  const handleSelectAll = (checked: boolean) =>
    setSelectedIds(checked ? filteredContacts.map((contact) => contact.id) : []);

  const handleSelectContact = (contactId: string, checked: boolean) =>
    setSelectedIds((prev) =>
      checked ? [...prev, contactId] : prev.filter((id) => id !== contactId),
    );

  const handleAdd = async (input: ContactInput) => {
    if (await addContact(input)) closeModal();
  };

  const handleUpdate = async (contact: Contact) => {
    if (await updateContact(contact)) closeModal();
  };

  const handleDelete = async () => {
    if (modal?.type !== 'delete') return;
    if (await deleteContact(modal.contact)) closeModal();
  };

  const handleBulkDelete = async () => {
    if (await deleteContacts(selectedIds)) {
      setSelectedIds([]);
      closeModal();
    }
  };

  const handleStartCall = async (agentId: string) => {
    if (modal?.type !== 'call') return;
    if (await startCall(modal.contact, agentId)) closeModal();
  };

  let content: React.ReactNode;
  if (lists.isLoading) {
    content = (
      <ListSkeleton rows={6} className="rounded-lg border border-gray-200 dark:border-gray-700" />
    );
  } else if (lists.error) {
    content = (
      <ErrorState
        title="Couldn't load your contact lists"
        message={lists.error}
        onRetry={lists.reload}
      />
    );
  } else if (!selectedList) {
    content = (
      <EmptyState
        icon={ListPlus}
        title="No contact lists yet"
        description="A default contact list is created when you sign up. Once a list exists, its contacts appear here."
        className="rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700"
      />
    );
  } else {
    content = (
      <ContactsTable
        selectedList={selectedList}
        filteredContacts={filteredContacts}
        selectedContacts={selectedIds}
        searchTerm={searchTerm}
        isLoading={contacts.isLoading}
        error={contacts.error}
        onRetry={contacts.reload}
        onSearchChange={setSearchTerm}
        onSelectAll={handleSelectAll}
        onSelectContact={handleSelectContact}
        onEditContact={(contact) => setModal({ type: 'edit', contact })}
        onDeleteContact={(contact) => setModal({ type: 'delete', contact })}
        onCallContact={(contact) => setModal({ type: 'call', contact })}
        onViewCallHistory={(contact) => setModal({ type: 'history', contact })}
        onAddContact={() => setModal({ type: 'add' })}
        onImport={() => setModal({ type: 'import' })}
        onBatchCall={() => setModal({ type: 'batch-call' })}
        onBatchDelete={(ids) => ids.length > 0 && setModal({ type: 'bulk-delete' })}
      />
    );
  }

  return (
    <div className="flex h-full min-w-0 flex-col space-y-6 p-4 sm:p-6">
      <PageHeader title="Contacts" description="Manage your contacts for outreach campaigns." />

      <div className="min-h-0 flex-1">{content}</div>

      <AddContactModal
        show={modal?.type === 'add'}
        isLoading={isSaving}
        onClose={closeModal}
        onAddContact={handleAdd}
        listName={selectedList?.name || ''}
      />
      <EditContactModal
        show={modal?.type === 'edit'}
        isLoading={isSaving}
        onClose={closeModal}
        onUpdateContact={handleUpdate}
        contact={modal?.type === 'edit' ? modal.contact : null}
      />
      <ConfirmDialog
        open={modal?.type === 'delete'}
        onOpenChange={(open) => !open && closeModal()}
        title="Delete Contact"
        description={`Are you sure you want to delete the contact "${
          modal?.type === 'delete' ? modal.contact.name : ''
        }"? This action cannot be undone.`}
        confirmText="Delete"
        loading={isSaving}
        onConfirm={handleDelete}
      />
      <ConfirmDialog
        open={modal?.type === 'bulk-delete'}
        onOpenChange={(open) => !open && closeModal()}
        title={`Delete ${selectedIds.length} Contacts`}
        description="Are you sure you want to delete the selected contacts? This action cannot be undone."
        confirmText="Delete"
        loading={isSaving}
        onConfirm={handleBulkDelete}
      />
      <CallHistoryModal
        show={modal?.type === 'history'}
        contact={modal?.type === 'history' ? modal.contact : null}
        onClose={closeModal}
      />
      <CsvImportModal
        isOpen={modal?.type === 'import'}
        onClose={closeModal}
        listId={selectedListId || 0}
        onImportComplete={() => void contacts.reload()}
      />
      <BatchCallModal
        isOpen={modal?.type === 'batch-call'}
        onClose={closeModal}
        selectedContacts={selectedContacts}
        onBatchCallComplete={() => {
          closeModal();
          setSelectedIds([]);
        }}
      />
      <AgentSelectionModal
        isOpen={modal?.type === 'call'}
        onClose={closeModal}
        onSelectAgent={handleStartCall}
        contactNumber={modal?.type === 'call' ? modal.contact.phone_number : ''}
        isStarting={isStarting}
      />
    </div>
  );
}
