import { getRequestContext } from '@cloudflare/next-on-pages';

interface EmailTemplate {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Send verification email to user
 */
export async function sendVerificationEmail(email: string, name: string, token: string): Promise<boolean> {
  const verificationUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/verify-email?token=${token}`;
  
  const template: EmailTemplate = {
    to: email,
    subject: 'Verify your Castform Voice account',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verify Your Email</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to Castform Voice!</h1>
          </div>
          
          <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
            <h2 style="color: #333; margin-top: 0;">Hi ${name},</h2>
            
            <p style="font-size: 16px; margin-bottom: 25px;">
              Thank you for signing up for Castform Voice! To complete your registration and start creating AI voice agents, please verify your email address.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationUrl}" 
                 style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block; font-size: 16px;">
                Verify Email Address
              </a>
            </div>
            
            <p style="font-size: 14px; color: #666; margin-top: 30px;">
              If the button doesn't work, you can copy and paste this link into your browser:
            </p>
            <p style="font-size: 14px; color: #667eea; word-break: break-all;">
              ${verificationUrl}
            </p>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            
            <p style="font-size: 12px; color: #999; text-align: center;">
              This verification link will expire in 24 hours. If you didn't create an account with Castform Voice, you can safely ignore this email.
            </p>
          </div>
        </body>
      </html>
    `,
    text: `
      Welcome to Castform Voice!
      
      Hi ${name},
      
      Thank you for signing up for Castform Voice! To complete your registration and start creating AI voice agents, please verify your email address by clicking the link below:
      
      ${verificationUrl}
      
      This verification link will expire in 24 hours. If you didn't create an account with Castform Voice, you can safely ignore this email.
      
      Best regards,
      The Castform Voice Team
    `
  };

  return await sendEmail(template);
}

/**
 * Send password reset email to user
 */
export async function sendPasswordResetEmail(email: string, name: string, token: string): Promise<boolean> {
  const resetUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
  
  const template: EmailTemplate = {
    to: email,
    subject: 'Reset your Castform Voice password',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reset Your Password</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Password Reset Request</h1>
          </div>
          
          <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
            <h2 style="color: #333; margin-top: 0;">Hi ${name},</h2>
            
            <p style="font-size: 16px; margin-bottom: 25px;">
              We received a request to reset your password for your Castform Voice account. Click the button below to create a new password.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background: #dc3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block; font-size: 16px;">
                Reset Password
              </a>
            </div>
            
            <p style="font-size: 14px; color: #666; margin-top: 30px;">
              If the button doesn't work, you can copy and paste this link into your browser:
            </p>
            <p style="font-size: 14px; color: #dc3545; word-break: break-all;">
              ${resetUrl}
            </p>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            
            <p style="font-size: 12px; color: #999; text-align: center;">
              This password reset link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
            </p>
          </div>
        </body>
      </html>
    `,
    text: `
      Password Reset Request
      
      Hi ${name},
      
      We received a request to reset your password for your Castform Voice account. Click the link below to create a new password:
      
      ${resetUrl}
      
      This password reset link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
      
      Best regards,
      The Castform Voice Team
    `
  };

  return await sendEmail(template);
}

/**
 * Send email using the configured email service
 * This is a placeholder that logs emails to console in development
 * In production, integrate with your preferred email service (Resend, SendGrid, etc.)
 */
async function sendEmail(template: EmailTemplate): Promise<boolean> {
  try {
    // In development, just log the email to console
    if (process.env.NODE_ENV === 'development') {
      console.log('📧 Email would be sent:', {
        to: template.to,
        subject: template.subject,
        preview: template.text.substring(0, 100) + '...'
      });
      return true;
    }

    // TODO: Integrate with your email service here
    // Example with Resend:
    /*
    const { env } = getRequestContext();
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Castform Voice <noreply@castformvoice.com>',
        to: [template.to],
        subject: template.subject,
        html: template.html,
        text: template.text,
      }),
    });

    return response.ok;
    */

    // For now, return true to simulate successful email sending
    console.log('📧 Email sending simulated for:', template.to);
    return true;

  } catch (error) {
    console.error('📧 Email sending failed:', error);
    return false;
  }
}
