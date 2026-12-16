import 'server-only';
import { BadRequestError } from '@/server/http';
import { generateText } from '@/server/integrations/gemini';
import { logger } from '@/server/logger';

/** Max characters of page text sent to the model. */
const MAX_TEXT_LENGTH = 15000;

async function fetchWebsiteText(url: string): Promise<string> {
  let html: string;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch website: ${res.status} ${res.statusText}`);
    html = await res.text();
  } catch (error) {
    logger.warn('Could not fetch website for summary', { url, error: String(error) });
    throw new BadRequestError('Could not retrieve website content.');
  }

  // Very basic HTML-to-text; good enough to feed a summarisation prompt.
  return html
    .replace(/<style[^>]*>.*?<\/style>/gs, '')
    .replace(/<script[^>]*>.*?<\/script>/gs, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, MAX_TEXT_LENGTH);
}

/** Fetches a public web page and asks Gemini for an agent-oriented summary of it. */
export async function summarizeWebsite(url: string): Promise<string> {
  const websiteText = await fetchWebsiteText(url);
  const prompt = `Please provide a detailed and informative summary of the following website content. Focus on the key services, products, mission, and any other relevant information that would be useful for a customer service AI agent. The summary should be well-structured, easy to understand, and comprehensive. Website content: "${websiteText}"`;
  return generateText(prompt);
}
