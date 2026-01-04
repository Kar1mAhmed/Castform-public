# Email/Password Authentication Setup Guide

This guide will help you complete the setup of email/password authentication for Castform Voice.

## 🚀 Quick Start

### 1. Run Database Migration

Execute the migration to add authentication fields to your database:

```sql
-- Run this in your database (Cloudflare D1)
-- File: migrations/011_add_credentials_auth.sql

ALTER TABLE Users ADD COLUMN password_hash TEXT;
ALTER TABLE Users ADD COLUMN email_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE Users ADD COLUMN email_verification_token TEXT;
ALTER TABLE Users ADD COLUMN email_verification_expires TIMESTAMP;
ALTER TABLE Users ADD COLUMN password_reset_token TEXT;
ALTER TABLE Users ADD COLUMN password_reset_expires TIMESTAMP;
ALTER TABLE Users ADD COLUMN auth_provider TEXT DEFAULT 'google';

CREATE INDEX IF NOT EXISTS users_email_index ON Users(email);
CREATE INDEX IF NOT EXISTS users_verification_token_index ON Users(email_verification_token);
CREATE INDEX IF NOT EXISTS users_reset_token_index ON Users(password_reset_token);
```

### 2. Test the Implementation

1. **Visit your landing page** - You should see "Sign In" and "Get Started" buttons
2. **Click "Get Started"** - Opens the signup modal
3. **Create an account** - Fill out the form and submit
4. **Check console logs** - You'll see the verification email details logged
5. **Test login** - Try signing in with your new credentials (note: email verification is required)

## 📧 Email Service Integration

Currently, emails are logged to the console in development. To send real emails:

### Option 1: Resend (Recommended)

1. **Sign up for Resend**: https://resend.com
2. **Get your API key** from the dashboard
3. **Add to environment variables**:
   ```env
   RESEND_API_KEY=your_api_key_here
   ```
4. **Update email.ts** - Uncomment the Resend integration code in `/app/lib/email.ts`

### Option 2: SendGrid

1. **Sign up for SendGrid**: https://sendgrid.com
2. **Get your API key**
3. **Add to environment variables**:
   ```env
   SENDGRID_API_KEY=your_api_key_here
   ```
4. **Update email.ts** with SendGrid integration

### Option 3: Custom SMTP

Integrate with any SMTP provider by updating the `sendEmail` function in `/app/lib/email.ts`.

## 🔧 Configuration

### Environment Variables

Add these to your `.env.local` file:

```env
# Required for password reset/verification links
NEXTAUTH_URL=http://localhost:3000  # Update for production

# Email service (choose one)
RESEND_API_KEY=your_resend_key
# OR
SENDGRID_API_KEY=your_sendgrid_key
```

### Production Deployment

1. **Update NEXTAUTH_URL** to your production domain
2. **Set up email service** with production credentials
3. **Test email delivery** in production environment

## 🎯 Features Included

### ✅ Authentication Methods
- **Google OAuth** (existing, unchanged)
- **Email/Password** (new)
- **Seamless switching** between methods

### ✅ Security Features
- **Password hashing** with PBKDF2 (100,000 iterations)
- **Email verification** required for new accounts
- **Password reset** with secure tokens
- **Token expiration** (24h for verification, 1h for reset)
- **Proper validation** with Zod schemas

### ✅ User Experience
- **Unified modal** for login/signup/forgot password
- **Modern design** with dark mode support
- **Form validation** with helpful error messages
- **Loading states** and success feedback
- **Mobile responsive** design

### ✅ Pages Created
- `/verify-email` - Email verification page
- `/reset-password` - Password reset page
- **AuthModal** component for all authentication flows

## 🧪 Testing Checklist

### Basic Functionality
- [ ] Sign up with email/password
- [ ] Receive verification email (check console in dev)
- [ ] Verify email via link
- [ ] Sign in with verified credentials
- [ ] Request password reset
- [ ] Reset password via link
- [ ] Sign in with new password

### Google OAuth
- [ ] Google sign-in still works
- [ ] Existing Google users can still access dashboard
- [ ] New Google users get default contact list

### Edge Cases
- [ ] Try signing up with existing email
- [ ] Try signing in with unverified email
- [ ] Try using expired verification token
- [ ] Try using expired reset token
- [ ] Test form validation errors

## 🔍 Troubleshooting

### Common Issues

**"Email verification required"**
- Check that `email_verified` is set to `true` in database
- Ensure verification link was clicked

**"Invalid or expired token"**
- Tokens expire (24h for verification, 1h for reset)
- Generate new token if needed

**Email not sending**
- Check email service configuration
- Verify API keys in environment variables
- Check console logs for error messages

**Database errors**
- Ensure migration was run successfully
- Check that new columns exist in Users table

### Debug Mode

Enable debug logging by adding to your auth configuration:

```typescript
// In app/lib/auth.ts
debug: process.env.NODE_ENV === 'development'
```

## 📝 Next Steps

1. **Run the migration** to add database fields
2. **Test the basic flow** with console email logging
3. **Set up email service** for production
4. **Customize email templates** in `/app/lib/email.ts`
5. **Add additional validation** as needed
6. **Monitor authentication metrics** in production

## 🎨 Customization

### Email Templates
Edit templates in `/app/lib/email.ts`:
- Update branding and colors
- Modify email content
- Add your logo/images

### UI Components
Customize the AuthModal in `/app/components/auth/AuthModal.tsx`:
- Update styling and colors
- Modify form fields
- Add additional validation

### Validation Rules
Update password requirements in:
- `/app/api/auth/signup/route.ts`
- `/app/api/auth/reset-password/route.ts`
- `/app/components/auth/AuthModal.tsx`

---

🎉 **Congratulations!** You now have a complete dual authentication system with both Google OAuth and email/password support.
