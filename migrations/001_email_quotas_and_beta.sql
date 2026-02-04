-- Migration: Add email logging, alert cooldown, and beta tracking
-- Run this SQL on your Neon database

-- 1. Add email logging table
CREATE TABLE IF NOT EXISTS email_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    website_id UUID,
    email_type VARCHAR(50) NOT NULL,
    recipient_email VARCHAR(255) NOT NULL,
    metadata JSONB,
    sent_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_log_user_date ON email_log(user_id, sent_at);
CREATE INDEX IF NOT EXISTS idx_email_log_sent_date ON email_log(sent_at);

-- 2. Add alert cooldown tracking table
CREATE TABLE IF NOT EXISTS alert_cooldown (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id UUID NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    last_sent_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(website_id, alert_type)
);

CREATE INDEX IF NOT EXISTS idx_alert_cooldown_website ON alert_cooldown(website_id);

-- 3. Add beta tracking to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS beta_expires_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS last_digest_sent_at TIMESTAMP;

-- 4. Update existing FREE users plan_tier if needed
-- (Optional: Uncomment if you want to update existing users)
-- UPDATE users SET plan_tier = 'FREE' WHERE plan_tier IS NULL OR plan_tier = '';

COMMENT ON TABLE email_log IS 'Tracks all emails sent for quota enforcement and analytics';
COMMENT ON TABLE alert_cooldown IS 'Prevents alert spam with 15-minute cooldown per site per alert type';
COMMENT ON COLUMN users.beta_expires_at IS 'Timestamp when beta access expires (30 days from signup during beta launch)';
COMMENT ON COLUMN users.last_digest_sent_at IS 'Last time digest email was sent to user (for daily summaries)';
