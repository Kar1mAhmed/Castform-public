'use client';

import { useState } from 'react';
import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field, Spinner } from '@/features/shared/ui';
import type { ConnectPhoneNumberInput } from '../api';
import { TwilioInstructions } from './TwilioInstructions';

interface ConnectNumberFormProps {
  onConnect: (input: ConnectPhoneNumberInput) => void;
  isSubmitting: boolean;
}

const EMPTY: ConnectPhoneNumberInput = {
  name: '',
  number: '',
  twilioAccountSid: '',
  twilioAuthToken: '',
};

export function ConnectNumberForm({ onConnect, isSubmitting }: ConnectNumberFormProps) {
  const [values, setValues] = useState(EMPTY);
  const set = (key: keyof ConnectPhoneNumberInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConnect(values);
  };

  return (
    <Card className="mx-auto max-w-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2">
            <Settings className="h-6 w-6 text-primary" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-xl text-gray-900 dark:text-gray-100">
              Connect Your Phone Number
            </CardTitle>
            <CardDescription>
              Provide your Twilio credentials to connect your existing phone number
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          <TwilioInstructions />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field id="phone-name" label="Friendly Name" required>
              <Input
                id="phone-name"
                value={values.name}
                onChange={set('name')}
                placeholder="e.g., Sales Hotline"
                required
              />
            </Field>
            <Field
              id="phone-number"
              label="Phone Number"
              hint="E.164 format, e.g. +15551234567"
              required
            >
              <Input
                id="phone-number"
                type="tel"
                value={values.number}
                onChange={set('number')}
                placeholder="+15551234567"
                aria-describedby="phone-number-hint"
                required
              />
            </Field>
          </div>

          <Field id="twilio-sid" label="Twilio Account SID" required>
            <Input
              id="twilio-sid"
              value={values.twilioAccountSid}
              onChange={set('twilioAccountSid')}
              placeholder="AC..."
              autoComplete="off"
              required
            />
          </Field>

          <Field id="twilio-token" label="Twilio Auth Token" required>
            <Input
              id="twilio-token"
              type="password"
              value={values.twilioAuthToken}
              onChange={set('twilioAuthToken')}
              placeholder="Your Twilio Auth Token"
              autoComplete="off"
              required
            />
          </Field>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting && <Spinner size="sm" label={null} className="mr-2 text-current" />}
            {isSubmitting ? 'Connecting...' : 'Connect Number'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
