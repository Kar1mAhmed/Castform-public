-- Add username field to Users table for username/password authentication
-- Note: Cannot add UNIQUE constraint directly in SQLite, will add it after
ALTER TABLE Users ADD COLUMN username TEXT;

-- Create unique index for username (this enforces uniqueness)
CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON Users(username);

-- Remove email verification fields since we're not using email verification
-- Note: SQLite doesn't support DROP COLUMN directly, so we'll work around existing fields

-- Drop email verification token indexes first
DROP INDEX IF EXISTS users_verification_token_index;
DROP INDEX IF EXISTS users_reset_token_index;
