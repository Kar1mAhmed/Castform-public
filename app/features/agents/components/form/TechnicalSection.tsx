import { AlertTriangle } from 'lucide-react';
import { Field, FormSection, NativeSelect } from '@/features/shared/ui';
import {
  LANGUAGES,
  MODELS,
  TOOLS,
  TRANSCRIBERS,
  VOICES,
  getModelDisplayName,
  isLanguageCode,
  isModelProvider,
  isTranscriberProvider,
  type ModelProvider,
  type TranscriberProvider,
} from '../../options';
import type { AgentFormValues, SetAgentField } from '../../hooks/useAgentForm';

interface TechnicalSectionProps {
  values: AgentFormValues;
  setField: SetAgentField;
  setTranscriberProvider: (provider: TranscriberProvider) => void;
  setModelProvider: (provider: ModelProvider) => void;
}

export function TechnicalSection({
  values,
  setField,
  setTranscriberProvider,
  setModelProvider,
}: TechnicalSectionProps) {
  return (
    <FormSection title="Technical Setup">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="agent-transcriber" label="Transcriber">
          <div className="space-y-2">
            <NativeSelect
              id="agent-transcriber"
              value={values.transcriberProvider}
              onChange={(e) => {
                if (isTranscriberProvider(e.target.value)) setTranscriberProvider(e.target.value);
              }}
            >
              {Object.keys(TRANSCRIBERS).map((provider) => (
                <option key={provider} value={provider}>
                  {provider}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Transcriber model"
              value={values.transcriberModel}
              onChange={(e) => setField('transcriberModel', e.target.value)}
            >
              {TRANSCRIBERS[values.transcriberProvider].map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </NativeSelect>
          </div>
        </Field>

        <Field id="agent-model" label="Model">
          <div className="space-y-2">
            <NativeSelect
              id="agent-model"
              value={values.modelProvider}
              onChange={(e) => {
                if (isModelProvider(e.target.value)) setModelProvider(e.target.value);
              }}
            >
              {Object.keys(MODELS).map((provider) => (
                <option key={provider} value={provider}>
                  {provider}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Model name"
              value={values.modelName}
              onChange={(e) => setField('modelName', e.target.value)}
            >
              {MODELS[values.modelProvider].map((model) => (
                <option key={model} value={model}>
                  {getModelDisplayName(model)}
                </option>
              ))}
            </NativeSelect>
          </div>
        </Field>

        <Field id="agent-language" label="Language">
          <NativeSelect
            id="agent-language"
            value={values.language}
            onChange={(e) => {
              if (isLanguageCode(e.target.value)) setField('language', e.target.value);
            }}
          >
            {Object.entries(LANGUAGES).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <Field id="agent-voice" label="Voice (ElevenLabs)">
          <NativeSelect
            id="agent-voice"
            value={values.voiceId}
            onChange={(e) => setField('voiceId', e.target.value)}
            aria-describedby="agent-voice-note"
          >
            {Object.entries(VOICES).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </NativeSelect>
          <p
            id="agent-voice-note"
            className="flex items-center gap-1 text-xs text-yellow-700 dark:text-yellow-400"
          >
            <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
            Make sure the selected voice can speak the language you picked
          </p>
        </Field>
      </div>
    </FormSection>
  );
}

export function ToolsSection({
  values,
  setField,
}: Pick<TechnicalSectionProps, 'values' | 'setField'>) {
  return (
    <FormSection title="Tools">
      <Field id="agent-tool" label="Select a tool">
        <NativeSelect
          id="agent-tool"
          value={values.tool}
          onChange={(e) => setField('tool', e.target.value)}
        >
          {TOOLS.map((tool) => (
            <option key={tool.value} value={tool.value}>
              {tool.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
    </FormSection>
  );
}
