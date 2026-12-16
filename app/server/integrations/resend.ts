import { getEnv } from '@/server/env';
import { logger } from '@/server/logger';

/**
 * Transactional email via Resend (https://resend.com/docs/api-reference).
 *
 * Optional bindings: RESEND_API_KEY and EMAIL_FROM. Without an API key
 * emails are not sent; the call is logged and reported as successful so
 * flows keep working in development.
 */

interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

type EmailEnv = CloudflareEnv & {
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  NEXTAUTH_URL?: string;
};

const DEFAULT_FROM = 'Castform Voice <noreply@castformvoice.com>';
const RESEND_ENDPOINT = 'https://api.resend.com/emails';

function emailEnv(): EmailEnv {
  return getEnv() as EmailEnv;
}

function appUrl(path: string): string {
  const base = emailEnv().NEXTAUTH_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';
  return new URL(path, base).toString();
}

export async function sendEmail(message: EmailMessage): Promise<boolean> {
  const env = emailEnv();
  if (!env.RESEND_API_KEY) {
    logger.info('Email not sent (RESEND_API_KEY not configured)', { subject: message.subject });
    return true;
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM || DEFAULT_FROM,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });
    if (!response.ok) {
      logger.error('Resend rejected email', { status: response.status, subject: message.subject });
      return false;
    }
    return true;
  } catch (error) {
    logger.error('Email sending failed', error);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

interface ActionEmail {
  title: string;
  heading: string;
  name: string;
  intro: string;
  buttonLabel: string;
  buttonColor: string;
  url: string;
  footer: string;
}

/** Escapes text interpolated into email HTML (user names are user-controlled). */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderActionEmail(e: ActionEmail): Pick<EmailMessage, 'html' | 'text'> {
  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${e.title}</title>
  </head>
  <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
      <h1 style="color: white; margin: 0; font-size: 28px;">${e.heading}</h1>
    </div>
    <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
      <h2 style="color: #333; margin-top: 0;">Hi ${escapeHtml(e.name)},</h2>
      <p style="font-size: 16px; margin-bottom: 25px;">${e.intro}</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${escapeHtml(e.url)}" style="background: ${e.buttonColor}; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block; font-size: 16px;">${e.buttonLabel}</a>
      </div>
      <p style="font-size: 14px; color: #666; margin-top: 30px;">If the button doesn't work, you can copy and paste this link into your browser:</p>
      <p style="font-size: 14px; color: ${e.buttonColor}; word-break: break-all;">${escapeHtml(e.url)}</p>
      <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
      <p style="font-size: 12px; color: #999; text-align: center;">${e.footer}</p>
    </div>
  </body>
</html>`;

  const text = `${e.heading}

Hi ${e.name},

${e.intro}

${e.url}

${e.footer}

Best regards,
The Castform Voice Team`;

  return { html, text };
}

/** Sends the "verify your email" message with a link to /verify-email. */
export function sendVerificationEmail(email: string, name: string, token: string): Promise<boolean> {
  const url = appUrl(`/verify-email?token=${encodeURIComponent(token)}`);
  return sendEmail({
    to: email,
    subject: 'Verify your Castform Voice account',
    ...renderActionEmail({
      title: 'Verify Your Email',
      heading: 'Welcome to Castform Voice!',
      name,
      intro:
        'Thank you for signing up for Castform Voice! To complete your registration and start creating AI voice agents, please verify your email address.',
      buttonLabel: 'Verify Email Address',
      buttonColor: '#667eea',
      url,
      footer:
        "This verification link will expire in 24 hours. If you didn't create an account with Castform Voice, you can safely ignore this email.",
    }),
  });
}

/** Sends the password reset message with a link to /reset-password. */
export function sendPasswordResetEmail(email: string, name: string, token: string): Promise<boolean> {
  const url = appUrl(`/reset-password?token=${encodeURIComponent(token)}`);
  return sendEmail({
    to: email,
    subject: 'Reset your Castform Voice password',
    ...renderActionEmail({
      title: 'Reset Your Password',
      heading: 'Password Reset Request',
      name,
      intro:
        'We received a request to reset your password for your Castform Voice account. Click the button below to create a new password.',
      buttonLabel: 'Reset Password',
      buttonColor: '#dc3545',
      url,
      footer:
        "This password reset link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.",
    }),
  });
}
