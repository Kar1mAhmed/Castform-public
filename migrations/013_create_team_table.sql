-- Create Team table for managing team invitations and memberships
CREATE TABLE Team (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,        -- The account owner who sent invitation
    member_id TEXT NOT NULL,       -- The user being invited (must exist in Users table)
    member_email TEXT NOT NULL,    -- Email of the member (for display)
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'active', 'refused'
    invited_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL, -- Auto-expire after 1 week
    joined_at TIMESTAMP NULL,      -- When they accepted
    FOREIGN KEY (owner_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES Users(id) ON DELETE CASCADE,
    UNIQUE(owner_id, member_id)    -- One relationship per owner-member pair
);

-- Create indexes for better query performance
CREATE INDEX team_owner_id_index ON Team(owner_id);
CREATE INDEX team_member_id_index ON Team(member_id);
