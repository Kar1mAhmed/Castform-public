import { Phone, Plus, Search, Trash2, Upload } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import type { ContactList } from '@/lib/types';

interface ContactsToolbarProps {
  list: ContactList;
  contactCount: number;
  selectedCount: number;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  onAddContact: () => void;
  onImport: () => void;
  onBatchCall: () => void;
  onBatchDelete: () => void;
}

/** List title, add/import buttons, search and bulk actions above the contacts table. */
export function ContactsToolbar({
  list,
  contactCount,
  selectedCount,
  searchTerm,
  onSearchChange,
  onAddContact,
  onImport,
  onBatchCall,
  onBatchDelete,
}: ContactsToolbarProps) {
  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">{list.name}</h2>
          <p className="text-sm text-muted-foreground">{contactCount} contacts</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onImport}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import CSV
          </Button>
          <Button onClick={onAddContact}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Contact
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <label htmlFor="contact-search" className="sr-only">
            Search contacts
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="contact-search"
            type="search"
            placeholder="Search contacts..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex gap-2" role="group" aria-label="Bulk actions">
          <Button
            onClick={onBatchCall}
            size="sm"
            disabled={selectedCount === 0}
            title={
              selectedCount === 0
                ? 'To do a batch call, select the contacts you wish to call and then select "Batch Call"'
                : undefined
            }
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Batch Call{selectedCount > 0 && ` (${selectedCount})`}
          </Button>
          {selectedCount > 0 && (
            <Button onClick={onBatchDelete} size="sm" variant="destructive">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete ({selectedCount})
            </Button>
          )}
        </div>
      </div>
      {selectedCount === 0 && (
        <p className="text-xs text-muted-foreground">
          Select contacts in the table to call or delete them in bulk.
        </p>
      )}
    </div>
  );
}
