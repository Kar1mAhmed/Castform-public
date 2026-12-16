'use client';

import * as React from 'react';
import { AlertTriangle } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from './button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Label of the confirming action; name the action ("Delete agent"), not "OK". */
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void | Promise<void>;
  /** Shows a spinner on the confirm button and blocks closing. */
  loading?: boolean;
  /** `destructive` (default) uses a red confirm button and warning icon. */
  tone?: 'destructive' | 'default';
  children?: React.ReactNode;
}

/**
 * Confirmation dialog for irreversible or significant actions.
 *
 *   <ConfirmDialog
 *     open={!!toDelete}
 *     onOpenChange={(o) => !o && setToDelete(null)}
 *     title="Delete this agent?"
 *     description="Scheduled calls using it will be cancelled."
 *     confirmText="Delete agent"
 *     loading={deleting}
 *     onConfirm={handleDelete}
 *   />
 */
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
  const destructive = tone === 'destructive';
  return (
    <Dialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)}>
      <DialogContent size="sm" hideClose>
        <DialogHeader className="flex-row items-start gap-4 pr-6">
          {destructive && (
            <span
              aria-hidden
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive',
              )}
            >
              <AlertTriangle className="h-5 w-5" />
            </span>
          )}
          <div className="space-y-1.5">
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
            {children}
          </div>
        </DialogHeader>
        <DialogFooter className="mt-4">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>
              {cancelText}
            </Button>
          </DialogClose>
          <Button variant={destructive ? 'destructive' : 'default'} loading={loading} onClick={() => void onConfirm()}>
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
