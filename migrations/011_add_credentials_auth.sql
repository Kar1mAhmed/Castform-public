-- Add password field to Users table for email/password authentication
ALTER TABLE Users ADD COLUMN password_hash TEXT;

-- Add email verification fields
ALTER TABLE Users ADD COLUMN email_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE Users ADD COLUMN email_verification_token TEXT;
ALTER TABLE Users ADD COLUMN email_verification_expires TIMESTAMP;

-- Add password reset fields
ALTER TABLE Users ADD COLUMN password_reset_token TEXT;
ALTER TABLE Users ADD COLUMN password_reset_expires TIMESTAMP;

-- Add provider field to track authentication method
ALTER TABLE Users ADD COLUMN auth_provider TEXT DEFAULT 'google';

-- Create index for email lookups (important for credentials auth)
CREATE INDEX IF NOT EXISTS users_email_index ON Users(email);

-- Create index for verification tokens
CREATE INDEX IF NOT EXISTS users_verification_token_index ON Users(email_verification_token);
CREATE INDEX IF NOT EXISTS users_reset_token_index ON Users(password_reset_token);
