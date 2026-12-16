/** Static choices offered by the agent form. */

export const TRANSCRIBERS = {
  deepgram: ['nova-2', 'nova-3'],
} as const satisfies Record<string, readonly string[]>;

export const MODELS = {
  openai: ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  anthropic: [
    'claude-3-5-sonnet-20241022',
    'claude-3-5-haiku-20241022',
    'claude-3-7-sonnet-20250219',
  ],
  google: ['gemini-1.5-pro-latest', 'gemini-1.5-flash-latest'],
  'deep-seek': ['deepseek-r1-distill-llama-70b'],
  mistral: ['mistral-saba-24b'],
} as const satisfies Record<string, readonly string[]>;

/** LLM price per minute, shown next to the model name. */
const MODEL_PRICING: Record<string, number> = {
  'gpt-4o-mini': 0.003,
  'gpt-4o': 0.021,
  'gpt-4-turbo': 0.018,
  'gpt-3.5-turbo': 0.003,
  'claude-3-5-sonnet-20241022': 0.027,
  'claude-3-5-haiku-20241022': 0.027,
  'claude-3-7-sonnet-20250219': 0.027,
  'gemini-1.5-pro-latest': 0.027,
  'gemini-1.5-flash-latest': 0.027,
  'deepseek-r1-distill-llama-70b': 0.003,
  'mistral-saba-24b': 0.0006,
};

export function getModelDisplayName(modelId: string): string {
  const price = MODEL_PRICING[modelId];
  return price === undefined ? modelId : `${modelId} ($${price.toFixed(4)}/min)`;
}

/** ElevenLabs voices, by id. */
export const VOICES: Record<string, string> = {
  // English female
  '1Vfh5513FvFZwXQWbXEP': 'Melissa_EH (American Female)',
  wrxvN1LZJIfL3HHvffqe: 'Bella (American Female)',
  fQ74DTbwd8TiAJFxu9v8: 'Kimber K (Female)',
  kdnRe2koJdOK4Ovxn2DI: 'Female Voice 4',
  S2fYVrVpl5QYHVJ1LkgT: 'Female Voice 5',
  W1d4m7LAGL3h893M1atp: 'Vexa (Female)',
  // English male
  J5iaaqzR5zn6HFG4jV3b: 'Joseph (American Male)',
  // Swedish
  '7UMEOkIJdI4hjmR2SWNq': 'Paul (Swedish)',
  '5kN3CFEeRreSoAQlWcb9': 'Cornelia (Swedish)',
  '2dhHLsmg0MVma2t041qT': 'Johannes (Swedish)',
  Dm2pqleCzqJpMQgIh5nm: 'Alex (Swedish)',
  SR5PqrZCNyNgSyTEWnLu: 'Niklas Neumann (Swedish)',
  aV6RoO53eIRcDLcrLZpr: 'Isak (Swedish)',
  otF9rqKzRHFgfwf6serQ: 'Sanna (Swedish)',
  P7VP2Nz77na387GG9r4V: 'Chris (Swedish)',
  // Danish
  '6SjhOkgKPuHxm8q0eIyp': 'Christian (Danish)',
  // German
  jfwdd64Nlhnj6vcFqRHZ: 'Fredrick (German)',
  h6uBOiAjLKklte8hdYio: 'Andreas (German)',
  '5XpnZmJA35ZNSAZfsjaz': 'Frida (German)',
};

export const LANGUAGES = {
  en: 'English',
  sv: 'Swedish',
  da: 'Danish',
  de: 'German',
  nl: 'Dutch',
} as const;

export const TONES = ['neutral', 'formal', 'friendly', 'assertive'] as const;
export const PACINGS = ['normal', 'slow', 'fast'] as const;
export const TOOLS = [
  { value: 'none', label: 'None' },
  { value: 'book_meeting', label: 'Book a Meeting' },
] as const;

export type TranscriberProvider = keyof typeof TRANSCRIBERS;
export type ModelProvider = keyof typeof MODELS;
export type LanguageCode = keyof typeof LANGUAGES;

export const VOICE_PROVIDER = '11labs';
export const DEFAULT_VOICE_ID = '1Vfh5513FvFZwXQWbXEP';

export function isTranscriberProvider(value: string): value is TranscriberProvider {
  return value in TRANSCRIBERS;
}

export function isModelProvider(value: string): value is ModelProvider {
  return value in MODELS;
}

export function isLanguageCode(value: string | undefined): value is LanguageCode {
  return !!value && value in LANGUAGES;
}
