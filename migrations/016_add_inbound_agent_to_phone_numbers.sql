-- Migration number: 016 
-- Created at: 2025-01-27 16:01:00
-- Description: Add inbound_agent_id field to phone_numbers table for inbound call handling

ALTER TABLE phone_numbers ADD COLUMN inbound_agent_id TEXT;

-- Add foreign key constraint (note: SQLite doesn't enforce foreign keys by default, but this documents the relationship)
-- The inbound_agent_id should reference Agents.id
