'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { promptTemplates } from '@/lib/prompt-templates';
import {
  Field,
  FormSection,
  NativeSelect,
  TextInput,
  Textarea,
  Spinner,
} from '@/features/shared/ui';
import { agentsApi } from '../../api';
import { PACINGS, TONES } from '../../options';
import type { AgentFormValues, SetAgentField } from '../../hooks/useAgentForm';

interface BehaviorSectionProps {
  values: AgentFormValues;
  setField: SetAgentField;
}

export function BehaviorSection({ values, setField }: BehaviorSectionProps) {
  const [isSummarizing, setIsSummarizing] = useState(false);

  const handleSummarize = async () => {
    if (!values.websiteUrl) {
      toast.error('Please enter a website URL to summarize.');
      return;
    }
    setIsSummarizing(true);
    try {
      setField('websiteSummary', await agentsApi.summarizeWebsite(values.websiteUrl));
      toast.success('Website summarized successfully!');
    } catch {
      toast.error('Failed to summarize website.');
    } finally {
      setIsSummarizing(false);
    }
  };

  return (
    <FormSection title="Behavior & Knowledge">
      <Field
        id="agent-template"
        label="Prompt Template (Optional)"
        hint="Replaces the prompt below."
      >
        <NativeSelect
          id="agent-template"
          defaultValue=""
          aria-describedby="agent-template-hint"
          onChange={(e) => {
            const template = promptTemplates.find((t) => t.id === e.target.value);
            if (template) setField('agentGoal', template.prompt);
          }}
        >
          <option value="">Select a template...</option>
          {promptTemplates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.name}
            </option>
          ))}
        </NativeSelect>
      </Field>

      <Field id="agent-goal" label="Agent Prompt" required>
        <Textarea
          id="agent-goal"
          value={values.agentGoal}
          onChange={(e) => setField('agentGoal', e.target.value)}
          required
          rows={4}
          placeholder="e.g., Schedule appointments for a dental clinic."
        />
      </Field>

      <Field id="agent-website" label="Website for Knowledge (Optional)">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <TextInput
            type="url"
            id="agent-website"
            value={values.websiteUrl}
            onChange={(e) => setField('websiteUrl', e.target.value)}
            placeholder="https://example.com"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={handleSummarize}
            disabled={isSummarizing || !values.websiteUrl}
            className="whitespace-nowrap"
          >
            {isSummarizing && <Spinner size="sm" label={null} className="mr-2 text-current" />}
            {isSummarizing ? 'Summarizing...' : 'Get Summary'}
          </Button>
        </div>
      </Field>

      {values.websiteSummary && (
        <div
          aria-live="polite"
          className="rounded-md border border-gray-200 bg-white p-3 text-sm text-gray-600 dark:border-gray-600 dark:bg-gray-700/50 dark:text-gray-300"
        >
          {values.websiteSummary}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="agent-tone" label="Tone">
          <NativeSelect
            id="agent-tone"
            value={values.tone}
            onChange={(e) => setField('tone', e.target.value)}
          >
            {TONES.map((tone) => (
              <option key={tone}>{tone}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="agent-pacing" label="Pacing">
          <NativeSelect
            id="agent-pacing"
            value={values.pacing}
            onChange={(e) => setField('pacing', e.target.value)}
          >
            {PACINGS.map((pacing) => (
              <option key={pacing}>{pacing}</option>
            ))}
          </NativeSelect>
        </Field>
      </div>
    </FormSection>
  );
}
