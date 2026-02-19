-- Migration 008: Multi-Region Monitoring Infrastructure
-- Adds support for geographic diversity in monitoring

-- Add region column to uptime_checks
ALTER TABLE uptime_checks 
ADD COLUMN region TEXT DEFAULT 'global';

-- Create regional health tracking table
CREATE TABLE regional_health (
    id TEXT PRIMARY KEY,
    website_id TEXT NOT NULL,
    region TEXT NOT NULL,
    
    -- Health Status
    is_healthy BOOLEAN DEFAULT TRUE,
    last_check_at TIMESTAMP,
    last_success_at TIMESTAMP,
    last_failure_at TIMESTAMP,
    
    -- Metrics
    consecutive_failures INTEGER DEFAULT 0,
    consecutive_successes INTEGER DEFAULT 0,
    avg_response_time INTEGER,
    
    -- Tracking
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (website_id) REFERENCES websites(id) ON DELETE CASCADE,
    UNIQUE (website_id, region)
);

-- Indexes for performance
CREATE INDEX idx_regional_health_website ON regional_health(website_id);
CREATE INDEX idx_regional_health_region ON regional_health(region);
CREATE INDEX idx_regional_health_status ON regional_health(website_id, is_healthy);

-- Comments
COMMENT ON TABLE regional_health IS 'Tracks health status per geographic region for multi-region monitoring';
COMMENT ON COLUMN regional_health.region IS 'Region code: us-east, us-west, eu-west, asia-pacific';
COMMENT ON COLUMN regional_health.consecutive_failures IS 'Number of consecutive failures, used for smart alerting';
