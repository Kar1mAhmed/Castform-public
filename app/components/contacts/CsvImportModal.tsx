'use client';

import { useRef, useState } from 'react';
import { FileText, Upload } from 'lucide-react';
import { toast } from 'sonner';
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import { getErrorMessage } from '@/lib/api-client';
import { contactsApi, type ImportResult } from '@/features/contacts/api';
import { parseContactsCsv } from '@/features/contacts/lib/csv';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  listId: number;
  onImportComplete: () => void;
}

function CsvInstructions() {
  return (
    <Alert variant="info" title="CSV Format Requirements:">
      <ul className="list-inside list-disc space-y-1">
        <li>
          <strong>Required columns:</strong> Name, Phone Number, Email
        </li>
        <li>
          <strong>Phone numbers:</strong> Country code format (e.g., 1234567890, +1234567890) -
          &quot;+&quot; will be added automatically if missing
        </li>
        <li>
          <strong>Email addresses:</strong> must be a valid format
        </li>
        <li>
          <strong>Additional columns:</strong> Will be added to the Info field
        </li>
      </ul>
      <p className="mt-2 text-xs">
        Column names are flexible: &quot;Name&quot;, &quot;Full Name&quot;, &quot;Phone&quot;,
        &quot;Phone Number&quot;, &quot;Email&quot;, etc.
      </p>
    </Alert>
  );
}

function ImportSummary({ result }: { result: ImportResult }) {
  return (
    <div className="space-y-4" aria-live="polite">
      <Alert variant="success" title="Import Completed">
        {result.added} contacts added successfully
        {result.ignored > 0 && `, ${result.ignored} contacts ignored`}
      </Alert>

      {result.ignoredContacts?.length > 0 && (
        <Alert variant="warning" title={`Ignored Contacts (${result.ignoredContacts.length})`}>
          <ul className="max-h-32 space-y-1 overflow-y-auto">
            {result.ignoredContacts.map((contact, index) => (
              <li key={index}>
                <strong>{contact.name}:</strong> {contact.reason}
              </li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  );
}

export default function CsvImportModal({
  isOpen,
  onClose,
  listId,
  onImportComplete,
}: CsvImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setFile(null);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    if (isProcessing) return;
    reset();
    onClose();
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (
      selected &&
      (selected.type === 'text/csv' || selected.name.toLowerCase().endsWith('.csv'))
    ) {
      setFile(selected);
      setImportResult(null);
    } else {
      toast.error('Please select a valid CSV file');
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setIsProcessing(true);
    try {
      const contacts = parseContactsCsv(await file.text());
      if (contacts.length === 0) {
        toast.error('No valid contacts found in CSV file');
        return;
      }

      const result = await contactsApi.bulkImport(listId, contacts);
      if (result.added > 0) {
        toast.success(`Successfully imported ${result.added} contacts`);
        setImportResult(result);
        onImportComplete();
      } else {
        toast.error('Import failed: ' + (result.errors ?? []).join(', '));
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'An unexpected error occurred during import.'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent size="lg" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Import Contacts from CSV</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-6">
          {!file && <CsvInstructions />}

          {!file && (
            <div className="rounded-xl border-2 border-dashed p-8 text-center">
              <FileText
                className="mx-auto mb-4 h-12 w-12 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="mb-4 text-muted-foreground">Select a CSV file to import contacts</p>
              <input
                ref={fileInputRef}
                id="csv-file"
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileSelect}
                className="sr-only"
              />
              <Button onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4" aria-hidden="true" />
                Choose CSV File
              </Button>
            </div>
          )}

          {file && !importResult && (
            <div className="flex items-center gap-3 rounded-lg bg-muted p-4">
              <FileText className="h-8 w-8 text-primary" aria-hidden="true" />
              <div>
                <p className="font-medium text-foreground">{file.name}</p>
                <p className="text-sm text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            </div>
          )}

          {importResult && <ImportSummary result={importResult} />}
        </DialogBody>
        <DialogFooter>
          {importResult ? (
            <Button onClick={handleClose}>Close</Button>
          ) : file ? (
            <>
              <Button onClick={reset} variant="outline" disabled={isProcessing}>
                Choose Different File
              </Button>
              <Button onClick={handleImport} loading={isProcessing}>
                {isProcessing ? 'Processing...' : 'Import Contacts'}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
