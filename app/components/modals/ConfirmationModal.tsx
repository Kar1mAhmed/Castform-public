'use client';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';

interface ConfirmationModalProps {
  isOpen: boolean;
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
}

/**
 * Destructive confirmation dialog.
 * Kept for existing callers; new code can use `ConfirmDialog` from `@/components/ui` directly.
 */
export default function ConfirmationModal({
  isOpen,
  isLoading = false,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
}: ConfirmationModalProps) {
  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      title={title}
      description={description}
      confirmText={confirmText}
      cancelText={cancelText}
      loading={isLoading}
      onConfirm={onConfirm}
    />
  );
}
