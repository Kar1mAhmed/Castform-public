'use client';

import { useEffect, useState } from 'react';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import type { E164Number } from 'libphonenumber-js';
import 'react-phone-number-input/style.css';
import './phone-input.css';
import { controlStyles } from '@/components/ui/input';
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
  Textarea,
} from '@/components/ui';
import type { Contact } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { ContactInput } from '../api';
import { composeInfo, parseInfo } from '../lib/contact-info';

interface FormValues {
  name: string;
  phoneNumber: E164Number | undefined;
  email: string;
  age: string;
  gender: string;
  location: string;
  job: string;
  info: string;
}

type FormErrors = { email?: string; phoneNumber?: string };

const EMPTY: FormValues = {
  name: '',
  phoneNumber: undefined,
  email: '',
  age: '',
  gender: '',
  location: '',
  job: '',
  info: '',
};

function valuesFromContact(contact: Contact | null | undefined): FormValues {
  if (!contact) return EMPTY;
  const { notes, fields } = parseInfo(contact.info);
  return {
    name: contact.name || '',
    phoneNumber: (contact.phone_number || undefined) as E164Number | undefined,
    email: contact.email || '',
    ...fields,
    info: notes,
  };
}

function validate(values: Pick<FormValues, 'email' | 'phoneNumber'>): FormErrors {
  const errors: FormErrors = {};
  if (values.email.trim() !== '' && !/\S+@\S+\.\S+/.test(values.email)) {
    errors.email = 'Invalid email address';
  }
  if (values.phoneNumber && !isValidPhoneNumber(values.phoneNumber)) {
    errors.phoneNumber = 'Invalid phone number. Please include the country code.';
  }
  return errors;
}

export interface ContactFormModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  submitLabel: string;
  pendingLabel: string;
  isSubmitting: boolean;
  /** Contact to prefill (edit mode). */
  contact?: Contact | null;
  onSubmit: (input: ContactInput) => void;
  /** Clear the fields after submitting (add mode). */
  resetOnSubmit?: boolean;
}

/** Shared add/edit contact form. */
export function ContactFormModal({
  open,
  onClose,
  title,
  submitLabel,
  pendingLabel,
  isSubmitting,
  contact,
  onSubmit,
  resetOnSubmit = false,
}: ContactFormModalProps) {
  const [values, setValues] = useState<FormValues>(() => valuesFromContact(contact));
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    setValues(valuesFromContact(contact));
    setErrors({});
  }, [contact]);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    // Re-validate live once a field has been flagged.
    if ((key === 'email' && errors.email) || (key === 'phoneNumber' && errors.phoneNumber)) {
      setErrors(validate(next));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !values.phoneNumber) return;

    onSubmit({
      name: values.name,
      phone_number: values.phoneNumber,
      email: values.email.trim() === '' ? null : values.email,
      info: composeInfo(values.info, values),
    });
    if (resetOnSubmit) {
      setValues(EMPTY);
      setErrors({});
    }
  };

  const formId = 'contact-form';
  const canSubmit =
    !!values.name && !!values.phoneNumber && Object.keys(errors).length === 0 && !isSubmitting;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isSubmitting && onClose()}>
      <DialogContent size="lg" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Name" required>
                <Input
                  id="contact-name"
                  value={values.name}
                  onChange={(e) => set('name', e.target.value)}
                  required
                  autoComplete="off"
                />
              </Field>
              <Field label="Phone Number" required error={errors.phoneNumber}>
                <PhoneInput
                  id="contact-phone"
                  international
                  defaultCountry="US"
                  value={values.phoneNumber}
                  onChange={(value) => set('phoneNumber', value)}
                  onBlur={() => setErrors(validate(values))}
                  className={cn(
                    controlStyles,
                    'flex h-10 items-center py-2 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20',
                    errors.phoneNumber && 'border-destructive focus-within:ring-destructive/20',
                  )}
                  numberInputProps={{ className: 'w-full bg-transparent focus:outline-none' }}
                />
              </Field>
            </div>

            <Field label="Email (optional)" error={errors.email}>
              <Input
                id="contact-email"
                type="email"
                value={values.email}
                onChange={(e) => set('email', e.target.value)}
                onBlur={() => setErrors(validate(values))}
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Age (optional)">
                <Input
                  id="contact-age"
                  type="number"
                  min={0}
                  value={values.age}
                  onChange={(e) => set('age', e.target.value)}
                />
              </Field>
              <Field label="Gender (optional)">
                <Input
                  id="contact-gender"
                  value={values.gender}
                  onChange={(e) => set('gender', e.target.value)}
                />
              </Field>
              <Field label="Location (optional)">
                <Input
                  id="contact-location"
                  value={values.location}
                  onChange={(e) => set('location', e.target.value)}
                />
              </Field>
              <Field label="Job Title (optional)">
                <Input
                  id="contact-job"
                  value={values.job}
                  onChange={(e) => set('job', e.target.value)}
                />
              </Field>
            </div>

            <Field label="Additional Info">
              <Textarea
                id="contact-info"
                value={values.info}
                onChange={(e) => set('info', e.target.value)}
                rows={3}
                className="min-h-0"
              />
            </Field>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={!canSubmit} loading={isSubmitting}>
            {isSubmitting ? pendingLabel : submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
