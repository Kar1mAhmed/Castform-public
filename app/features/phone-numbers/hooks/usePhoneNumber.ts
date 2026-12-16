'use client';

import { useCallback } from 'react';
import { useResource } from '@/hooks/useResource';
import { phoneNumbersApi, type ConnectPhoneNumberInput } from '../api';

/** The connected phone number (or `null`) plus connect / disconnect / inbound-agent actions. */
export function usePhoneNumber() {
  const { data, error, isLoading, reload, setData } = useResource(phoneNumbersApi.getOrNull);

  const connect = useCallback(
    async (input: ConnectPhoneNumberInput) => {
      const created = await phoneNumbersApi.connect(input);
      setData(created);
      return created;
    },
    [setData],
  );

  const disconnect = useCallback(async () => {
    await phoneNumbersApi.disconnect();
    setData(null);
  }, [setData]);

  const setInboundAgent = useCallback(
    async (agentId: string | null) => {
      await phoneNumbersApi.setInboundAgent(agentId);
      setData((prev) => (prev ? { ...prev, inbound_agent_id: agentId || undefined } : prev));
    },
    [setData],
  );

  return {
    phoneNumber: data ?? null,
    error,
    isLoading,
    reload,
    connect,
    disconnect,
    setInboundAgent,
  };
}
