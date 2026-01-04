    -- Organizations table for managing organization branding and settings
CREATE TABLE Organizations (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    logo_url TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Index for faster lookups by user_id
CREATE INDEX organizations_user_id_index ON Organizations(user_id);

-- Each user can have only one organization for now
CREATE UNIQUE INDEX organizations_user_id_unique ON Organizations(user_id);
