-- 002_add_last_login.sql
-- Adds last_login tracking to users table

ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;
