'use client';

import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
} from '@/components/ui';

interface InviteMemberCardProps {
  /** Resolves `true` when the invitation was sent (the field is then cleared). */
  onInvite: (email: string) => Promise<boolean>;
}

export function InviteMemberCard({ onInvite }: InviteMemberCardProps) {
  const [email, setEmail] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setIsSending(true);
    try {
      if (await onInvite(trimmed)) setEmail('');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <UserPlus className="h-5 w-5" aria-hidden="true" />
          Invite Team Member
        </CardTitle>
        <CardDescription>Invite someone to access your account</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Email Address">
            <Input
              id="invite-email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>
          <Button type="submit" loading={isSending} className="w-full">
            {isSending ? 'Sending...' : 'Send Invitation'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
