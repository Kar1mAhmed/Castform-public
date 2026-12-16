/**
 * Local UI primitives for the dashboard features.
 *
 * They mirror the props of the shared primitives being added to
 * `app/components/ui` (ConfirmDialog, EmptyState, PageHeader, Skeleton,
 * Spinner, Dialog) so they can be swapped for those once available.
 */
export { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog';
export { EmptyState, type EmptyStateProps } from './EmptyState';
export { ErrorState, type ErrorStateProps } from './ErrorState';
export { Modal, type ModalProps } from './Modal';
export { PageHeader, type PageHeaderProps } from './PageHeader';
export { CardGridSkeleton, ListSkeleton, Skeleton } from './Skeleton';
export { LoadingBlock } from './LoadingBlock';
export { Spinner, type SpinnerProps } from './Spinner';
export { StatusPill, type StatusTone } from './StatusPill';
export {
  Field,
  FormSection,
  NativeSelect,
  TextInput,
  Textarea,
  describedBy,
  type FieldProps,
} from './Form';
