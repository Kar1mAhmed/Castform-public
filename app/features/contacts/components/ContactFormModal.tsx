'use client';

import { useEffect, useState } from 'react';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import type { E164Number } from 'libphonenumber-js';
import 'react-phone-number-input/style.css';
import './phone-input.css';
import { Button } from '@/components/ui/button';
import type { Contact } from '@/lib/types';
import { Field, Modal, Spinner, TextInput, Textarea, describedBy } from '@/features/shared/ui';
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
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      dismissible={!isSubmitting}
      size="lg"
      title={title}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={!canSubmit}>
            {isSubmitting && <Spinner size="sm" label={null} className="mr-2 text-current" />}
            {isSubmitting ? pendingLabel : submitLabel}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field id="contact-name" label="Name" required>
            <TextInput
              id="contact-name"
              value={values.name}
              onChange={(e) => set('name', e.target.value)}
              required
              autoComplete="off"
            />
          </Field>
          <Field id="contact-phone" label="Phone Number" required error={errors.phoneNumber}>
            <div
              className={`flex w-full items-center rounded-md border bg-white px-3 py-2 focus-within:ring-2 focus-within:ring-primary dark:bg-gray-700 ${
                errors.phoneNumber ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            >
              <PhoneInput
                id="contact-phone"
                international
                defaultCountry="US"
                value={values.phoneNumber}
                onChange={(value) => set('phoneNumber', value)}
                onBlur={() => setErrors(validate(values))}
                required
                numberInputProps={{
                  className:
                    'w-full bg-transparent text-gray-900 focus:outline-none dark:text-gray-100',
                  ...describedBy('contact-phone', { error: errors.phoneNumber }),
                }}
              />
            </div>
          </Field>
        </div>

        <Field id="contact-email" label="Email (optional)" error={errors.email}>
          <TextInput
            id="contact-email"
            type="email"
            value={values.email}
            onChange={(e) => set('email', e.target.value)}
            onBlur={() => setErrors(validate(values))}
            {...describedBy('contact-email', { error: errors.email })}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field id="contact-age" label="Age (optional)">
            <TextInput
              id="contact-age"
              type="number"
              min={0}
              value={values.age}
              onChange={(e) => set('age', e.target.value)}
            />
          </Field>
          <Field id="contact-gender" label="Gender (optional)">
            <TextInput
              id="contact-gender"
              value={values.gender}
              onChange={(e) => set('gender', e.target.value)}
            />
          </Field>
          <Field id="contact-location" label="Location (optional)">
            <TextInput
              id="contact-location"
              value={values.location}
              onChange={(e) => set('location', e.target.value)}
            />
          </Field>
          <Field id="contact-job" label="Job Title (optional)">
            <TextInput
              id="contact-job"
              value={values.job}
              onChange={(e) => set('job', e.target.value)}
            />
          </Field>
        </div>

        <Field id="contact-info" label="Additional Info">
          <Textarea
            id="contact-info"
            value={values.info}
            onChange={(e) => set('info', e.target.value)}
            rows={3}
          />
        </Field>
      </form>
    </Modal>
  );
}
