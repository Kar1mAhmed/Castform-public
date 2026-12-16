'use client';

import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle, FileText, Info, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/api-client';
import { contactsApi, type ImportResult } from '@/features/contacts/api';
import { parseContactsCsv } from '@/features/contacts/lib/csv';
import { Modal, Spinner } from '@/features/shared/ui';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  listId: number;
  onImportComplete: () => void;
}

function CsvInstructions() {
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
      <div className="flex items-start gap-3">
        <Info
          className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-400"
          aria-hidden="true"
        />
        <div className="text-sm text-blue-800 dark:text-blue-200">
          <h3 className="mb-2 font-medium">CSV Format Requirements:</h3>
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
        </div>
      </div>
    </div>
  );
}

function ImportSummary({ result }: { result: ImportResult }) {
  return (
    <div className="space-y-4" aria-live="polite">
      <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-900/20">
        <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" aria-hidden="true" />
        <div>
          <p className="font-medium text-green-800 dark:text-green-200">Import Completed</p>
          <p className="text-sm text-green-700 dark:text-green-300">
            {result.added} contacts added successfully
            {result.ignored > 0 && `, ${result.ignored} contacts ignored`}
          </p>
        </div>
      </div>

      {result.ignoredContacts?.length > 0 && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-900/20">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-yellow-600 dark:text-yellow-400"
              aria-hidden="true"
            />
            <div className="flex-1">
              <h4 className="mb-2 font-medium text-yellow-800 dark:text-yellow-200">
                Ignored Contacts ({result.ignoredContacts.length})
              </h4>
              <ul className="max-h-32 space-y-1 overflow-y-auto text-sm text-yellow-700 dark:text-yellow-300">
                {result.ignoredContacts.map((contact, index) => (
                  <li key={index}>
                    <strong>{contact.name}:</strong> {contact.reason}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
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
    <Modal
      open={isOpen}
      onOpenChange={(open) => !open && handleClose()}
      dismissible={!isProcessing}
      size="lg"
      title="Import Contacts from CSV"
      footer={
        importResult ? (
          <Button onClick={handleClose}>Close</Button>
        ) : file ? (
          <>
            <Button onClick={reset} variant="outline" disabled={isProcessing}>
              Choose Different File
            </Button>
            <Button onClick={handleImport} disabled={isProcessing}>
              {isProcessing && <Spinner size="sm" label={null} className="mr-2 text-current" />}
              {isProcessing ? 'Processing...' : 'Import Contacts'}
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
        )
      }
    >
      <div className="space-y-6">
        {!file && <CsvInstructions />}

        {!file && (
          <div className="rounded-lg border-2 border-dashed border-gray-300 p-8 text-center dark:border-gray-600">
            <FileText className="mx-auto mb-4 h-12 w-12 text-gray-400" aria-hidden="true" />
            <p className="mb-4 text-gray-600 dark:text-gray-400">
              Select a CSV file to import contacts
            </p>
            <input
              ref={fileInputRef}
              id="csv-file"
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileSelect}
              className="sr-only"
            />
            <Button onClick={() => fileInputRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
              Choose CSV File
            </Button>
          </div>
        )}

        {file && !importResult && (
          <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-4 dark:bg-gray-700">
            <FileText className="h-8 w-8 text-primary" aria-hidden="true" />
            <div>
              <p className="font-medium text-gray-900 dark:text-white">{file.name}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
        )}

        {importResult && <ImportSummary result={importResult} />}
      </div>
    </Modal>
  );
}
