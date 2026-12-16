import { Field, Input, Textarea } from '@/components/ui';
import { FormSection } from '@/features/shared/ui';
import type { AgentFormValues, SetAgentField } from '../../hooks/useAgentForm';

interface SectionProps {
  values: AgentFormValues;
  setField: SetAgentField;
}

export function IdentitySection({ values, setField }: SectionProps) {
  return (
    <FormSection title="Agent Identity">
      <Field label="Name" required>
        <Input
          id="agent-name"
          value={values.name}
          onChange={(e) => setField('name', e.target.value)}
          required
          autoComplete="off"
        />
      </Field>
      <Field label="Description (Optional)">
        <Textarea
          id="agent-description"
          value={values.description}
          onChange={(e) => setField('description', e.target.value)}
          rows={2}
          className="min-h-0"
        />
      </Field>
    </FormSection>
  );
}

export function ConversationSection({ values, setField }: SectionProps) {
  return (
    <FormSection title="Conversation Hooks">
      <Field
        label="First Message (Optional)"
        hint={<>Type {'{{name}}'} to insert the user name.</>}
      >
        <Input
          id="agent-first-message"
          value={values.firstMessage}
          onChange={(e) => setField('firstMessage', e.target.value)}
        />
      </Field>
    </FormSection>
  );
}
