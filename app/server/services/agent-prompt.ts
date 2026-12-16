import 'server-only';
import type { VapiApiRequestToolPayload } from '@/server/integrations/vapi';

/**
 * Builds the system prompt and Vapi tool definitions for a voice agent.
 * Pure functions: no I/O, easy to unit test.
 */

export const BOOK_MEETING_TOOL = 'book_meeting';

export interface AgentPromptFields {
  agent_goal: string;
  website_summary?: string | null;
  tone: string;
  pacing: string;
  language?: string | null;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  sv: 'Swedish',
  da: 'Danish',
  de: 'German',
  nl: 'Dutch',
};

/**
 * Which flow the prompt/tool is built for. Creation and update historically
 * used slightly different booking instructions; kept separate for now.
 */
export type BookingVariant = 'create' | 'update';

const BOOKING_PROMPTS: Record<BookingVariant, string> = {
  create: `You are a professional scheduling assistant. Your goal is to efficiently book appointment. You must collect a suitable date and time. Today's date is {{now}}. If the tool fails, apologize and explain that you'll need to try again, don't mention any links or websites about booking a meeting, also confirm the time zone for the user.`,
  update: `You are a professional scheduling assistant. Your goal is to efficiently book appointments by collecting the date and time for the meeting. Today's date is {{now}}. If the tool fails, apologize and explain that you'll need to try again.`,
};

/** The base system prompt: goal, knowledge base, tone, language and contact variables. */
export function buildBasePrompt(fields: AgentPromptFields): string {
  let prompt = `**Agent Goal:**\n${fields.agent_goal}\n\n`;

  if (fields.website_summary) {
    prompt += `**Website Summary (Knowledge Base):**\n${fields.website_summary}\n\n`;
  }

  prompt += `**Tone and Pacing:**\nYou should adopt a ${fields.tone} tone and maintain a ${fields.pacing} pace throughout the conversation.`;

  if (fields.language) {
    const languageName = LANGUAGE_NAMES[fields.language] || fields.language;
    prompt += `\n\n**Language:**\nYou must communicate primarily in ${languageName}. The language spoken is ${languageName}.`;
  }

  prompt += `**Contact information** Here's some of customer information some of maybe missing 
    name: {{name}}
    phone number: {{phone_number}}
    email: {{email}}
    info: {{info}}
    `;

  return prompt;
}

/** The full system prompt, prefixed with booking instructions when the agent books meetings. */
export function buildSystemPrompt(
  fields: AgentPromptFields & { tool?: string | null },
  variant: BookingVariant,
): string {
  const base = buildBasePrompt(fields);
  return fields.tool === BOOK_MEETING_TOOL ? `${BOOKING_PROMPTS[variant]}\n\n${base}` : base;
}

/** The Vapi `apiRequest` tool that lets the agent book a meeting on the account's calendar. */
export function buildBookMeetingTool(
  accountId: string,
  apiBaseUrl: string,
  variant: BookingVariant,
): VapiApiRequestToolPayload {
  const isCreate = variant === 'create';
  return {
    name: 'bookMeeting',
    type: 'apiRequest',
    url: `${apiBaseUrl}/api/book-meeting?userId=${encodeURIComponent(accountId)}`,
    method: 'POST',
    body: {
      type: 'object',
      properties: {
        dateTime: {
          type: 'string',
          description: 'The date and time for the appointment in ISO format. e.g. 2024-08-05T14:30:00Z',
        },
        attendeeEmail: {
          type: 'string',
          description: isCreate
            ? "The email address of the person {{email}} to book the meeting with. This should be the user you are talking to, keep it empty if you don't have an email, don't ask the user about it"
            : 'The email address of the person to book the meeting with. This should be the user you are talking to.',
        },
        description: {
          type: 'string',
          description: isCreate
            ? 'A brief summary or title for the meeting, with the user phone number {{phone_number}}'
            : 'A brief summary or title for the meeting.',
        },
      },
      required: isCreate ? ['dateTime', 'description'] : ['dateTime', 'attendeeEmail', 'description'],
    },
  };
}
