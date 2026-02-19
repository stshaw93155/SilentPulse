-- Migration: Update plan_tier enum to include new pricing tiers
-- Run this AFTER running 001_email_quotas_and_beta.sql

-- Add new plan tier values (if using ENUM type, recreate it. If VARCHAR, this is informational)
-- Since we're likely using VARCHAR, just ensure the column can hold the new values

-- Optional: Add CHECK constraint to validate plan tier values
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_plan_tier_check;

ALTER TABLE users 
ADD CONSTRAINT users_plan_tier_check 
CHECK (plan_tier IN ('FREE', 'BETA', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE'));

-- Update any existing STARTER/PRO users to new tiers (optional, based on your strategy)
-- UPDATE users SET plan_tier = 'FREELANCER' WHERE plan_tier = 'STARTER';
-- UPDATE users SET plan_tier = 'AGENCY' WHERE plan_tier = 'PRO';

COMMENT ON COLUMN users.plan_tier IS 'User subscription tier: FREE, BETA, SOLO, FREELANCER, AGENCY, PRO_AGENCY, ENTERPRISE';
