'use client';

import { useState, useTransition } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Badge, Button, ConfirmDialog } from '@/components/ui';
import type { CalendarConnection as CalendarConnectionRecord } from '@/lib/types';
import { getErrorMessage } from '@/lib/api-client';
import {
  connectGoogleCalendar,
  createTestBooking,
  disconnectCalendar,
} from '@/features/calendar/api';
import { GoogleIcon, MicrosoftIcon } from '@/features/calendar/components/ProviderIcons';

interface CalendarConnectionProps {
  initialConnection: CalendarConnectionRecord | null;
  userId: string;
}

function ConnectedCalendar({
  connection,
  isPending,
  onTestBooking,
  onDisconnect,
}: {
  connection: CalendarConnectionRecord;
  isPending: boolean;
  onTestBooking: () => void;
  onDisconnect: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-lg bg-muted/60 p-4">
        {connection.provider === 'google' ? <GoogleIcon /> : <MicrosoftIcon />}
        <div>
          <p className="font-medium text-foreground">{connection.account_email}</p>
          <Badge variant="success" dot className="mt-1">
            Connected
          </Badge>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-muted-foreground">Connected On</dt>
          <dd className="font-medium text-foreground">
            {format(new Date(connection.connected_at), 'PPP')}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Bookings Made</dt>
          <dd className="font-medium text-foreground">{connection.bookings_count}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
        <Button onClick={onTestBooking} loading={isPending}>
          Create Test Booking
        </Button>
        <Button variant="destructive" onClick={onDisconnect} disabled={isPending}>
          Disconnect
        </Button>
      </div>
    </div>
  );
}

function ConnectCalendar() {
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">
        You do not have a calendar connected. Please connect an account to get started.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <form action={connectGoogleCalendar}>
          <Button className="w-full sm:w-auto" type="submit">
            <GoogleIcon />
            Connect with Google
          </Button>
        </form>
        <Button className="w-full sm:w-auto" variant="secondary" disabled title="Coming soon">
          <MicrosoftIcon />
          Connect with Microsoft
        </Button>
      </div>
    </div>
  );
}

export default function CalendarConnection({ initialConnection, userId }: CalendarConnectionProps) {
  const [isPending, startTransition] = useTransition();
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const handleCreateTestBooking = () => {
    startTransition(async () => {
      try {
        await createTestBooking(userId);
        toast.success('Test booking created for tomorrow at 10:00');
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to create the test booking'));
      }
    });
  };

  const handleConfirmDisconnect = () => {
    startTransition(async () => {
      try {
        await disconnectCalendar(userId);
        toast.success('Calendar disconnected');
        setConfirmDisconnect(false);
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to disconnect the calendar'));
      }
    });
  };

  return (
    <>
      <section className="w-full max-w-2xl rounded-xl border bg-card p-6 text-card-foreground shadow-xs">
        <h2 className="mb-4 text-xl font-bold tracking-tight">Manage Calendar Connection</h2>
        {initialConnection ? (
          <ConnectedCalendar
            connection={initialConnection}
            isPending={isPending}
            onTestBooking={handleCreateTestBooking}
            onDisconnect={() => setConfirmDisconnect(true)}
          />
        ) : (
          <ConnectCalendar />
        )}
      </section>

      <ConfirmDialog
        open={confirmDisconnect}
        onOpenChange={setConfirmDisconnect}
        title="Disconnect Calendar"
        description="Are you sure you want to disconnect your calendar?"
        confirmText="Disconnect Calendar"
        loading={isPending}
        onConfirm={handleConfirmDisconnect}
      >
        <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
          <li>Removes access to your calendar data</li>
          <li>Disables automatic booking creation</li>
          <li>Requires re-authentication to reconnect</li>
        </ul>
        {initialConnection && (
          <p className="mt-4 rounded-md bg-muted p-3 text-xs text-muted-foreground">
            Connected account:{' '}
            <span className="font-medium">{initialConnection.account_email}</span>
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
