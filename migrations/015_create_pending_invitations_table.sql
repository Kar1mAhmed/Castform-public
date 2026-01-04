-- Migration: 015_create_pending_invitations_table.sql
-- Description: Create a table for storing pending invitations for users who don't exist yet

-- Create PendingInvitations table for storing invitations to non-existing users
CREATE TABLE PendingInvitations (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,        -- The account owner who sent invitation
    member_email TEXT NOT NULL,    -- Email of the invited user
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'accepted', 'expired'
    invited_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL, -- Auto-expire after 7 days
    accepted_at TIMESTAMP NULL,    -- When they accepted
    FOREIGN KEY (owner_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Create indexes for better query performance
CREATE INDEX pending_invitations_owner_id_index ON PendingInvitations(owner_id);
CREATE INDEX pending_invitations_member_email_index ON PendingInvitations(member_email);
CREATE INDEX pending_invitations_status_index ON PendingInvitations(status);

-- Create unique constraint to prevent duplicate invitations
CREATE UNIQUE INDEX pending_invitations_owner_email_unique ON PendingInvitations(owner_id, member_email); 