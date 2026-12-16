'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import ContactsTable from '@/components/contacts/ContactsTable'

import AddContactModal from '@/components/contacts/AddContactModal';
import EditContactModal from '@/components/contacts/EditContactModal';
import DeleteContactModal from '@/components/contacts/DeleteContactModal';
import CallHistoryModal from '@/components/contacts/CallHistoryModal';
import CsvImportModal from '@/components/contacts/CsvImportModal';
import ConfirmationModal from '@/components/modals/ConfirmationModal';
import BatchCallModal from '@/components/contacts/BatchCallModal';
import AgentSelectionModal from '@/components/dashboard/AgentSelectionModal';
import type { Contact } from '@/lib/types'
import { getErrorMessage } from '@/lib/api-client'
import { contactsApi, type ContactInput } from '@/features/contacts/api'
import { useContactLists, useContacts } from '@/features/contacts/hooks/useContacts'
import { callsApi } from '@/features/calls/api'
import { getCallerPhoneNumberId } from '@/features/calls/lib/caller-number'

export const runtime = 'edge';

export default function ContactsPage() {
  // State management
  const { lists: contactLists } = useContactLists();
  const [selectedListId, setSelectedListId] = useState<number | null>(null);
  const { contacts, reload: reloadContacts } = useContacts(selectedListId);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [isAgentModalOpen, setAgentModalOpen] = useState(false);
  const [isBatchCallModalOpen, setBatchCallModalOpen] = useState(false);

  // Modal states
  const [isAddContactModalOpen, setAddContactModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [showDeleteContactModal, setShowDeleteContactModal] = useState(false);
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);
  const [showCsvImportModal, setShowCsvImportModal] = useState(false);
  const [showCallHistoryModal, setShowCallHistoryModal] = useState(false);
  const [callHistoryContact, setCallHistoryContact] = useState<Contact | null>(null);

  // Form states
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Select the first list once the lists are loaded.
  useEffect(() => {
    if (selectedListId === null && typeof contactLists[0]?.id === 'number') {
      setSelectedListId(contactLists[0].id);
    }
  }, [contactLists, selectedListId]);

  const handleOpenEditModal = (contact: Contact) => {
    setEditingContact(contact);
    setEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setEditingContact(null);
    setEditModalOpen(false);
  };

  const handleUpdateContact = async (contactData: Contact) => {
    if (!contactData.id) return;
    setIsLoading(true);
    try {
      await contactsApi.update(contactData);
      toast.success('Contact updated successfully!');
      handleCloseEditModal();
      void reloadContacts();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update contact.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddContact = async (contactData: ContactInput) => {
    if (selectedListId === null) {
      toast.error('No contact list selected.');
      return;
    }
    setIsLoading(true);
    try {
      await contactsApi.create(selectedListId, contactData);
      toast.success('Contact added successfully!');
      void reloadContacts();
      setAddContactModalOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to add contact'));
    } finally {
      setIsLoading(false);
    }
  };

  const selectedList = contactLists.find(list => list.id === selectedListId);
  const listContacts = selectedListId !== null ? contacts.filter(contact => contact.list_id === selectedListId) : [];
  const filteredContacts = listContacts.filter(contact => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      contact.name.toLowerCase().includes(searchLower) ||
      (contact.email && contact.email.toLowerCase().includes(searchLower)) ||
      contact.phone_number.toLowerCase().includes(searchLower) ||
      (contact.info && contact.info.toLowerCase().includes(searchLower))
    );
  });

  // Event handlers
  const handleSelectAll = (checked: boolean) => {
    setSelectedContacts(checked ? filteredContacts.map(c => c.id) : []);
  };

  const handleSelectContact = (contactId: string, checked: boolean) => {
    setSelectedContacts(prev =>
      checked ? [...prev, contactId] : prev.filter(id => id !== contactId)
    );
  };

  const handleDeleteContact = (contact: Contact) => {
    setEditingContact(contact);
    setShowDeleteContactModal(true);
  };

  const handleBatchDelete = (contactIds: string[]) => {
    if (contactIds.length > 0) {
      setShowBatchDeleteModal(true);
    }
  };

  const confirmBatchDelete = async () => {
    if (typeof selectedList?.id !== 'number') return;
    setIsLoading(true);
    setShowBatchDeleteModal(false);
    try {
      const result = await contactsApi.bulkDelete(selectedContacts, selectedList.id);
      if (!result.success || typeof result.deletedCount !== 'number') {
        throw new Error(result.error || 'Failed to delete contacts');
      }
      toast.success(`${result.deletedCount} contacts deleted successfully.`);
      void reloadContacts();
      setSelectedContacts([]);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete contacts'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCallClick = (contact: Contact) => {
    setSelectedContact(contact);
    setAgentModalOpen(true);
  };

  const handleViewCallHistory = (contact: Contact) => {
    setCallHistoryContact(contact);
    setShowCallHistoryModal(true);
  };

  const handleBatchCall = () => {
    setBatchCallModalOpen(true);
  };

  const handleSelectAgent = async (agentId: string) => {
    if (!selectedContact) return;

    setIsLoading(true);
    try {
      const phoneNumberId = await getCallerPhoneNumberId();
      await callsApi.start({
        agentId,
        phoneNumberId,
        contact: {
          id: selectedContact.id,
          name: selectedContact.name,
          email: selectedContact.email,
          phone_number: selectedContact.phone_number,
          info: selectedContact.info,
          list_id: selectedContact.list_id,
        },
      });
      toast.success('Call initiated successfully!');
      setAgentModalOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteContactConfirm = async () => {
    if (!editingContact) return;
    setIsLoading(true);
    try {
      await contactsApi.remove(editingContact.id);
      toast.success('Contact deleted successfully!');
      setShowDeleteContactModal(false);
      setEditingContact(null);
      void reloadContacts();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete contact.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full p-6 space-y-6">

      <style jsx>{`
        .scrollbar-hide {
          -ms-overflow-style: none; /* IE and Edge */
          scrollbar-width: none; /* Firefox */
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none; /* Safari and Chrome */
        }
      `}</style>

      {/* Page Header */}
      <div className="flex-shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Contacts</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage your contacts for outreach campaigns.
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 space-y-6 overflow-hidden min-w-0">


        {/* Contacts Table Area */}
        {selectedList && (
          <div className="flex-1 overflow-hidden min-h-0">
            <ContactsTable
              selectedList={selectedList}
              filteredContacts={filteredContacts}
              selectedContacts={selectedContacts}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              onSelectAll={handleSelectAll}
              onSelectContact={handleSelectContact}
              onEditContact={handleOpenEditModal}
              onDeleteContact={handleDeleteContact}
              onCallContact={handleCallClick}
              onViewCallHistory={handleViewCallHistory}
              onAddContact={() => setAddContactModalOpen(true)}
              onImport={() => setShowCsvImportModal(true)}
              onBatchCall={handleBatchCall}
            onBatchDelete={handleBatchDelete}
            />
          </div>
        )}
      </div>

      {/* Modals */}
      <AddContactModal
        show={isAddContactModalOpen}
        isLoading={isLoading}
        onClose={() => setAddContactModalOpen(false)}
        onAddContact={handleAddContact}
        listName={selectedList?.name || ''}
      />
      <EditContactModal
        show={isEditModalOpen}
        isLoading={isLoading}
        onClose={handleCloseEditModal}
        onUpdateContact={handleUpdateContact}
        contact={editingContact}
      />
      <ConfirmationModal
        isOpen={showBatchDeleteModal}
        onClose={() => setShowBatchDeleteModal(false)}
        onConfirm={confirmBatchDelete}
        isLoading={isLoading}
        title={`Delete ${selectedContacts.length} Contacts`}
        description="Are you sure you want to delete the selected contacts? This action cannot be undone."
        confirmText="Delete"
      />

      <DeleteContactModal
        show={showDeleteContactModal}
        isLoading={isLoading}
        onClose={() => setShowDeleteContactModal(false)}
        onConfirm={handleDeleteContactConfirm}
        contactName={editingContact?.name || ''}
      />
      <CallHistoryModal
        show={showCallHistoryModal}
        contact={callHistoryContact}
        onClose={() => {
          setShowCallHistoryModal(false);
          setCallHistoryContact(null);
        }}
      />
      <CsvImportModal
        isOpen={showCsvImportModal}
        onClose={() => setShowCsvImportModal(false)}
        listId={selectedListId || 0}
        onImportComplete={() => {
          if (selectedListId) {
            void reloadContacts();
          }
        }}
      />

      <BatchCallModal
        isOpen={isBatchCallModalOpen}
        onClose={() => setBatchCallModalOpen(false)}
        selectedContacts={selectedContacts.map(id => filteredContacts.find(c => c.id === id)!).filter(Boolean)}
        onBatchCallComplete={() => {
          setBatchCallModalOpen(false);
          setSelectedContacts([]);
          // Optionally refresh calls data or show success message
        }}
      />

      {selectedContact && (
        <AgentSelectionModal
          isOpen={isAgentModalOpen}
          onClose={() => setAgentModalOpen(false)}
          onSelectAgent={handleSelectAgent}
          contactNumber={selectedContact.phone_number}
        />
      )}
    </div>
  );
}