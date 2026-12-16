'use client';

import { useState, useTransition } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { CalendarConnection as CalendarConnectionRecord } from '@/lib/types';
import { getErrorMessage } from '@/lib/api-client';
import {
  connectGoogleCalendar,
  createTestBooking,
  disconnectCalendar,
} from '@/features/calendar/api';
import { GoogleIcon, MicrosoftIcon } from '@/features/calendar/components/ProviderIcons';
import { ConfirmDialog, Spinner } from '@/features/shared/ui';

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
    <div className="space-y-4 text-left">
      <div className="flex items-center gap-4 rounded-lg bg-gray-50 p-4 dark:bg-gray-700/50">
        {connection.provider === 'google' ? <GoogleIcon /> : <MicrosoftIcon />}
        <div>
          <p className="font-medium text-gray-900 dark:text-gray-100">{connection.account_email}</p>
          <p className="text-sm text-green-600 dark:text-green-400">Connected</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Connected On</dt>
          <dd className="font-medium text-gray-900 dark:text-gray-100">
            {format(new Date(connection.connected_at), 'PPP')}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Bookings Made</dt>
          <dd className="font-medium text-gray-900 dark:text-gray-100">
            {connection.bookings_count}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-4 dark:border-gray-700">
        <Button onClick={onTestBooking} disabled={isPending}>
          {isPending && <Spinner size="sm" label={null} className="mr-2 text-current" />}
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
      <p className="text-gray-600 dark:text-gray-400">
        You do not have a calendar connected. Please connect an account to get started.
      </p>
      <div className="flex flex-col justify-center gap-4 sm:flex-row">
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
      <section className="mt-8 w-full max-w-2xl rounded-lg border border-gray-200 bg-white p-6 text-center shadow-md dark:border-gray-700 dark:bg-gray-800">
        <h2 className="mb-4 text-xl font-semibold text-gray-900 dark:text-gray-100">
          Manage Calendar Connection
        </h2>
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
        <ul className="list-inside list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>Removes access to your calendar data</li>
          <li>Disables automatic booking creation</li>
          <li>Requires re-authentication to reconnect</li>
        </ul>
        {initialConnection && (
          <p className="mt-4 rounded-md bg-gray-50 p-3 text-xs text-gray-500 dark:bg-gray-700/50 dark:text-gray-400">
            Connected account:{' '}
            <span className="font-medium">{initialConnection.account_email}</span>
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
