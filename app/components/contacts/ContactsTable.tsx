'use client';

import { useEffect, useRef } from 'react';
import { History, Pencil, Phone, Trash2, Users } from 'lucide-react';
import {
  Button,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import type { Contact, ContactList } from '@/lib/types';
import { ContactsToolbar } from '@/features/contacts/components/ContactsToolbar';
import { ErrorState, ListSkeleton } from '@/features/shared/ui';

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

const checkbox = 'h-4 w-4 rounded border-input accent-primary';
const muted = 'whitespace-nowrap text-muted-foreground';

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
    <div className="flex h-full flex-col rounded-xl border bg-card shadow-xs">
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

      <div className="overflow-auto border-t">
        {isLoading ? (
          <ListSkeleton rows={5} />
        ) : error ? (
          <ErrorState
            title="Couldn't load contacts"
            message={error}
            onRetry={onRetry}
            className="m-4"
          />
        ) : filteredContacts.length === 0 ? (
          <EmptyState
            icon={Users}
            className="m-4"
            title="No contacts found"
            description={
              searchTerm ? 'Try adjusting your search terms' : 'Get started by adding a contact'
            }
          />
        ) : (
          <Table bare>
            <TableHeader className="sticky top-0 bg-muted">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 px-4">
                  <input
                    ref={selectAllRef}
                    id="contacts-select-all"
                    type="checkbox"
                    className={checkbox}
                    onChange={(e) => onSelectAll(e.target.checked)}
                    checked={allSelected}
                    aria-label="Select all contacts"
                  />
                </TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Phone Number</TableHead>
                <TableHead className="hidden md:table-cell">Email</TableHead>
                <TableHead className="hidden lg:table-cell">Info</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredContacts.map((contact) => (
                <TableRow
                  key={contact.id}
                  data-state={selectedContacts.includes(contact.id) ? 'selected' : undefined}
                >
                  <TableCell>
                    <input
                      type="checkbox"
                      className={checkbox}
                      checked={selectedContacts.includes(contact.id)}
                      onChange={(e) => onSelectContact(contact.id, e.target.checked)}
                      aria-label={`Select ${contact.name}`}
                    />
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-medium text-foreground">
                    {contact.name}
                  </TableCell>
                  <TableCell className={muted}>{contact.phone_number}</TableCell>
                  <TableCell className={`${muted} hidden md:table-cell`}>
                    {truncate(contact.email, 25)}
                  </TableCell>
                  <TableCell className={`${muted} hidden lg:table-cell`}>
                    {truncate(contact.info, 30)}
                  </TableCell>
                  <TableCell className="py-2 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        onClick={() => onCallContact(contact)}
                        variant="ghost"
                        size="icon"
                        className="text-success hover:bg-success/10 hover:text-success"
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
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete ${contact.name}`}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
