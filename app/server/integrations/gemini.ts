import 'server-only';
import { AppError, UpstreamError } from '@/server/http';
import { getEnv } from '@/server/env';
import { logger } from '@/server/logger';

/** Minimal client for Google's Gemini `generateContent` API. */

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_MODEL = 'gemini-1.5-pro-latest';

interface GenerateContentResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
}

function apiKey(): string {
  let key: string | undefined;
  try {
    key = getEnv().GEMINI_API_KEY;
  } catch {
    key = undefined;
  }
  key ||= process.env.GEMINI_API_KEY;
  if (!key) throw new AppError('GEMINI_API_KEY is not configured', 500, 'config_error');
  return key;
}

/** Sends a single text prompt and returns the first candidate's text. */
export async function generateText(prompt: string, model = DEFAULT_MODEL): Promise<string> {
  // The key goes in a header rather than the query string so it never ends up in URL logs.
  const res = await fetch(`${GEMINI_BASE_URL}/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey() },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });

  const data = (await res.json().catch(() => null)) as GenerateContentResponse | null;
  if (!res.ok) {
    logger.error(`Gemini generateContent failed with ${res.status}`, data);
    throw new UpstreamError('Failed to generate summary from Gemini', data);
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new UpstreamError('Gemini returned an empty response');
  return text;
}
