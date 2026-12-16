'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button, Field, Input, Label, Textarea } from '@/components/ui';
import { promptTemplates } from '@/lib/prompt-templates';
import { FormSection, NativeSelect } from '@/features/shared/ui';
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
      <Field label="Prompt Template (Optional)" hint="Replaces the prompt below.">
        <NativeSelect
          id="agent-template"
          defaultValue=""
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

      <Field label="Agent Prompt" required>
        <Textarea
          id="agent-goal"
          value={values.agentGoal}
          onChange={(e) => setField('agentGoal', e.target.value)}
          required
          rows={4}
          placeholder="e.g., Schedule appointments for a dental clinic."
        />
      </Field>

      <div className="space-y-2">
        <Label htmlFor="agent-website">Website for Knowledge (Optional)</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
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
            disabled={!values.websiteUrl}
            loading={isSummarizing}
            className="whitespace-nowrap"
          >
            {isSummarizing ? 'Summarizing...' : 'Get Summary'}
          </Button>
        </div>
      </div>

      {values.websiteSummary && (
        <div
          aria-live="polite"
          className="rounded-md border bg-card p-3 text-sm text-muted-foreground"
        >
          {values.websiteSummary}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Tone">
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
        <Field label="Pacing">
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
