-- Add language field to Agents table
ALTER TABLE Agents ADD COLUMN language TEXT DEFAULT 'en';
