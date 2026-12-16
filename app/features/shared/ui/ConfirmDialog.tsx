'use client';

import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void | Promise<void>;
  /** Disables both buttons and shows a spinner on the confirm button. */
  loading?: boolean;
  tone?: 'destructive' | 'default';
  children?: React.ReactNode;
}

/** Confirmation step before destructive or irreversible actions. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  loading = false,
  tone = 'destructive',
  children,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      dismissible={!loading}
      title={
        <span className="flex items-center gap-2">
          {tone === 'destructive' && (
            <AlertTriangle className="h-5 w-5 flex-shrink-0 text-red-500" aria-hidden="true" />
          )}
          {title}
        </span>
      }
      description={description}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            {cancelText}
          </Button>
          <Button
            variant={tone === 'destructive' ? 'destructive' : 'default'}
            onClick={() => void onConfirm()}
            disabled={loading}
          >
            {loading && <Spinner size="sm" label={null} className="mr-2 text-current" />}
            {confirmText}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
