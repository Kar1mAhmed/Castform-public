'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api-client';
import type { Contact } from '@/lib/types';
import { callsApi } from '../api';
import { getCallerPhoneNumberId } from '../lib/caller-number';

/** Start a single outbound call from the connected number. Resolves `true` on success. */
export function useStartCall() {
  const [isStarting, setIsStarting] = useState(false);

  const startCall = async (contact: Contact, agentId: string) => {
    setIsStarting(true);
    try {
      const phoneNumberId = await getCallerPhoneNumberId();
      await callsApi.start({
        agentId,
        phoneNumberId,
        contact: {
          id: contact.id,
          name: contact.name,
          email: contact.email,
          phone_number: contact.phone_number,
          info: contact.info,
          list_id: contact.list_id,
        },
      });
      toast.success('Call initiated successfully!');
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      setIsStarting(false);
    }
  };

  return { startCall, isStarting };
}
