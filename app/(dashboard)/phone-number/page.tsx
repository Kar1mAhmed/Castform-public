'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api-client';
import { useAgents } from '@/features/agents/hooks/useAgents';
import type { ConnectPhoneNumberInput } from '@/features/phone-numbers/api';
import { usePhoneNumber } from '@/features/phone-numbers/hooks/usePhoneNumber';
import { describeConnectError } from '@/features/phone-numbers/lib/errors';
import { ConnectNumberForm } from '@/features/phone-numbers/components/ConnectNumberForm';
import { ConnectedNumberCard } from '@/features/phone-numbers/components/ConnectedNumberCard';
import { InboundAgentCard } from '@/features/phone-numbers/components/InboundAgentCard';
import { TwilioInstructions } from '@/features/phone-numbers/components/TwilioInstructions';
import { ConfirmDialog, ErrorState, PageHeader, Skeleton } from '@/features/shared/ui';

export default function PhoneNumberPage() {
  const number = usePhoneNumber();
  const { agents, isLoading: isLoadingAgents } = useAgents();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdatingAgent, setIsUpdatingAgent] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const handleConnect = async (input: ConnectPhoneNumberInput) => {
    setIsSubmitting(true);
    try {
      await number.connect(input);
      toast.success('Phone number connected successfully!');
    } catch (error) {
      toast.error('Connection Failed', { description: describeConnectError(error) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDisconnect = async () => {
    setIsSubmitting(true);
    try {
      await number.disconnect();
      toast.success('Phone number disconnected successfully!');
      setConfirmDisconnect(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssignAgent = async (agentId: string | null) => {
    setIsUpdatingAgent(true);
    try {
      await number.setInboundAgent(agentId);
      toast.success(
        agentId ? 'Inbound agent assigned successfully!' : 'Inbound agent removed successfully!',
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsUpdatingAgent(false);
    }
  };

  let content: React.ReactNode;
  if (number.isLoading || isLoadingAgents) {
    content = (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2" role="status" aria-label="Loading">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  } else if (number.error) {
    content = (
      <ErrorState
        title="Couldn't load your phone number"
        message={number.error}
        onRetry={number.reload}
      />
    );
  } else if (number.phoneNumber) {
    content = (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ConnectedNumberCard
            phoneNumber={number.phoneNumber}
            onDisconnect={() => setConfirmDisconnect(true)}
          />
          <InboundAgentCard
            agents={agents}
            inboundAgentId={number.phoneNumber.inbound_agent_id}
            isUpdating={isUpdatingAgent}
            onAssign={handleAssignAgent}
          />
        </div>
        <TwilioInstructions />
      </div>
    );
  } else {
    content = <ConnectNumberForm onConnect={handleConnect} isSubmitting={isSubmitting} />;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <PageHeader
          title="Phone Number Management"
          description="Connect your Twilio phone number and configure inbound call handling"
        />
        {content}
      </div>

      <ConfirmDialog
        open={confirmDisconnect}
        onOpenChange={setConfirmDisconnect}
        title="Disconnect phone number?"
        description={`${number.phoneNumber?.number ?? 'This number'} will stop receiving calls and can no longer be used for outbound campaigns until you connect it again.`}
        confirmText="Disconnect"
        loading={isSubmitting}
        onConfirm={handleDisconnect}
      />
    </div>
  );
}
