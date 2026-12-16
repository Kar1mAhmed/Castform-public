/**
 * Castform UI primitives
 * ======================
 * Import from the barrel or from the individual file (both are fine):
 *   import { Button, Card, Dialog } from '@/components/ui';
 *   import { Button } from '@/components/ui/button';
 *
 * All primitives are styled with the semantic tokens in app/globals.css
 * (bg-background, text-foreground, text-muted-foreground, bg-card, border,
 * bg-primary, bg-accent, text-success, text-warning, text-destructive, ...).
 * Prefer those tokens over raw gray-* / indigo-* classes; they handle dark
 * mode automatically, so `dark:` variants are rarely needed.
 *
 * Primitive            Key props
 * -------------------  ----------------------------------------------------------
 * Button               variant: default|secondary|outline|ghost|destructive|link
 *                      size: sm|default|lg|icon|icon-sm, loading, asChild
 * Card (+Header, Title, Description, Content, Footer)
 *                      variant: default|muted|interactive
 * Badge                variant: default|secondary|outline|destructive|success|warning|info|live, dot
 * Input / Textarea     native props; aria-invalid for error styling
 * Label                required
 * Field                label, hint, error, required, labelAction; wraps one control
 * Select (+Trigger, Value, Content, Item, ItemWithDescription, Group, Label, Separator)
 * Dialog (+Trigger, Content[size, hideClose], Header, Body, Footer, Title, Description, Close)
 * ConfirmDialog        open, onOpenChange, title, description, confirmText, onConfirm, loading, tone
 * Alert                variant: info|success|warning|destructive|neutral, title, icon
 * Table (+Header, Body, Footer, Row, Head, Cell, Caption)   bare
 * Tabs (+List, Trigger, Content)   value/defaultValue/onValueChange
 * Skeleton             size with className
 * Spinner              size: sm|md|lg|xl, label
 * EmptyState           icon, title, description, action, size: default|compact
 * PageHeader           title, description, actions
 * Avatar               name, src, size: sm|md|lg
 * Logo                 variant: full|mark
 */
export * from './alert';
export * from './avatar';
export * from './badge';
export * from './button';
export * from './card';
export * from './confirm-dialog';
export * from './dialog';
export * from './empty-state';
export * from './field';
export * from './input';
export * from './label';
export * from './logo';
export * from './page-header';
export * from './select';
export * from './skeleton';
export * from './spinner';
export * from './table';
export * from './tabs';
export * from './textarea';
