import { Field, FormSection, TextInput, Textarea } from '@/features/shared/ui';
import type { AgentFormValues, SetAgentField } from '../../hooks/useAgentForm';

interface SectionProps {
  values: AgentFormValues;
  setField: SetAgentField;
}

export function IdentitySection({ values, setField }: SectionProps) {
  return (
    <FormSection title="Agent Identity">
      <Field id="agent-name" label="Name" required>
        <TextInput
          id="agent-name"
          value={values.name}
          onChange={(e) => setField('name', e.target.value)}
          required
          autoComplete="off"
        />
      </Field>
      <Field id="agent-description" label="Description (Optional)">
        <Textarea
          id="agent-description"
          value={values.description}
          onChange={(e) => setField('description', e.target.value)}
          rows={2}
        />
      </Field>
    </FormSection>
  );
}

export function ConversationSection({ values, setField }: SectionProps) {
  return (
    <FormSection title="Conversation Hooks">
      <Field
        id="agent-first-message"
        label="First Message (Optional)"
        hint={<>Type {'{{name}}'} to insert the user name.</>}
      >
        <TextInput
          id="agent-first-message"
          value={values.firstMessage}
          onChange={(e) => setField('firstMessage', e.target.value)}
          aria-describedby="agent-first-message-hint"
        />
      </Field>
    </FormSection>
  );
}
