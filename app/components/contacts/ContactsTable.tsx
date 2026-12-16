'use client';

import { useEffect, useRef } from 'react';
import { History, Pencil, Phone, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Contact, ContactList } from '@/lib/types';
import { ContactsToolbar } from '@/features/contacts/components/ContactsToolbar';
import { EmptyState, ErrorState, ListSkeleton } from '@/features/shared/ui';

interface ContactsTableProps {
  selectedList: ContactList;
  filteredContacts: Contact[];
  selectedContacts: string[];
  searchTerm: string;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onSearchChange: (term: string) => void;
  onSelectAll: (checked: boolean) => void;
  onSelectContact: (contactId: string, checked: boolean) => void;
  onEditContact: (contact: Contact) => void;
  onDeleteContact: (contact: Contact) => void;
  onViewCallHistory: (contact: Contact) => void;
  onCallContact: (contact: Contact) => void;
  onAddContact: () => void;
  onImport: () => void;
  onBatchCall: (contactIds: string[]) => void;
  onBatchDelete: (contactIds: string[]) => void;
}

const truncate = (text: string | null | undefined, maxLength: number) => {
  if (!text) return '—';
  return text.length <= maxLength ? text : `${text.slice(0, maxLength)}...`;
};

const th =
  'px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300';
const td = 'whitespace-nowrap px-4 py-4 text-sm text-gray-500 dark:text-gray-400';

export default function ContactsTable({
  selectedList,
  filteredContacts,
  selectedContacts,
  searchTerm,
  isLoading = false,
  error = null,
  onRetry,
  onSearchChange,
  onSelectAll,
  onSelectContact,
  onEditContact,
  onDeleteContact,
  onViewCallHistory,
  onCallContact,
  onAddContact,
  onImport,
  onBatchCall,
  onBatchDelete,
}: ContactsTableProps) {
  const selectAllRef = useRef<HTMLInputElement>(null);
  const allSelected =
    filteredContacts.length > 0 && selectedContacts.length === filteredContacts.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate =
        selectedContacts.length > 0 && selectedContacts.length < filteredContacts.length;
    }
  }, [selectedContacts, filteredContacts.length]);

  return (
    <div className="flex h-full flex-col rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <ContactsToolbar
        list={selectedList}
        contactCount={filteredContacts.length}
        selectedCount={selectedContacts.length}
        searchTerm={searchTerm}
        onSearchChange={onSearchChange}
        onAddContact={onAddContact}
        onImport={onImport}
        onBatchCall={() => onBatchCall(selectedContacts)}
        onBatchDelete={() => onBatchDelete(selectedContacts)}
      />

      <div className="overflow-auto border-t border-gray-200 dark:border-gray-700">
        {isLoading ? (
          <ListSkeleton rows={5} />
        ) : error ? (
          <ErrorState title="Couldn't load contacts" message={error} onRetry={onRetry} />
        ) : filteredContacts.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No contacts found"
            description={
              searchTerm ? 'Try adjusting your search terms' : 'Get started by adding a contact'
            }
          />
        ) : (
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="sticky top-0 bg-gray-50 dark:bg-gray-700">
              <tr>
                <th scope="col" className="w-12 p-4">
                  <input
                    ref={selectAllRef}
                    id="contacts-select-all"
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    onChange={(e) => onSelectAll(e.target.checked)}
                    checked={allSelected}
                    aria-label="Select all contacts"
                  />
                </th>
                <th scope="col" className={th}>
                  Name
                </th>
                <th scope="col" className={th}>
                  Phone Number
                </th>
                <th scope="col" className={`${th} hidden md:table-cell`}>
                  Email
                </th>
                <th scope="col" className={`${th} hidden lg:table-cell`}>
                  Info
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
              {filteredContacts.map((contact) => (
                <tr key={contact.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="p-4">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                      checked={selectedContacts.includes(contact.id)}
                      onChange={(e) => onSelectContact(contact.id, e.target.checked)}
                      aria-label={`Select ${contact.name}`}
                    />
                  </td>
                  <td className={`${td} font-medium text-gray-900 dark:text-white`}>
                    {contact.name}
                  </td>
                  <td className={td}>{contact.phone_number}</td>
                  <td className={`${td} hidden md:table-cell`}>{truncate(contact.email, 25)}</td>
                  <td className={`${td} hidden lg:table-cell`}>{truncate(contact.info, 30)}</td>
                  <td className={`${td} text-right`}>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        onClick={() => onCallContact(contact)}
                        variant="ghost"
                        size="icon"
                        className="text-green-500 hover:text-green-600"
                        aria-label={`Call ${contact.name}`}
                        title="Call"
                      >
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        onClick={() => onViewCallHistory(contact)}
                        variant="ghost"
                        size="icon"
                        aria-label={`Call history for ${contact.name}`}
                        title="Call history"
                      >
                        <History className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        onClick={() => onEditContact(contact)}
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${contact.name}`}
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        onClick={() => onDeleteContact(contact)}
                        variant="ghost"
                        size="icon"
                        className="text-red-400 hover:text-red-600"
                        aria-label={`Delete ${contact.name}`}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
