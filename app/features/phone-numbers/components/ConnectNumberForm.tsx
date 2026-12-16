'use client';

import { useState } from 'react';
import { Settings } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  Input,
} from '@/components/ui';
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
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary-soft p-2">
            <Settings className="h-6 w-6 text-primary" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-xl">Connect Your Phone Number</CardTitle>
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
            <Field label="Friendly Name" required>
              <Input
                id="phone-name"
                value={values.name}
                onChange={set('name')}
                placeholder="e.g., Sales Hotline"
                required
              />
            </Field>
            <Field label="Phone Number" hint="E.164 format, e.g. +15551234567" required>
              <Input
                id="phone-number"
                type="tel"
                value={values.number}
                onChange={set('number')}
                placeholder="+15551234567"
                required
              />
            </Field>
          </div>

          <Field label="Twilio Account SID" required>
            <Input
              id="twilio-sid"
              value={values.twilioAccountSid}
              onChange={set('twilioAccountSid')}
              placeholder="AC..."
              autoComplete="off"
              required
            />
          </Field>

          <Field label="Twilio Auth Token" required>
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
          <Button type="submit" loading={isSubmitting} className="w-full">
            {isSubmitting ? 'Connecting...' : 'Connect Number'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
