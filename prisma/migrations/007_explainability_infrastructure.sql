-- Migration 007: Explainability Infrastructure
-- Adds tables for contextual alerts, deployment tracking, and traffic analysis

-- ============================================
-- Alert Incidents with Full Context
-- ============================================
CREATE TABLE IF NOT EXISTS alert_incidents (
    id TEXT PRIMARY KEY DEFAULT ('inc_' || lower(hex(randomblob(16)))),
    website_id TEXT NOT NULL,
    
    -- Classification
    incident_type TEXT NOT NULL CHECK (incident_type IN ('DOWNTIME', 'DEGRADATION', 'BROKEN_LINK', 'SSL_EXPIRY', 'CONTENT_CHANGE')),
    severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    
    -- Detection Timeline
    detected_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    first_seen_at TIMESTAMP,
    last_seen_at TIMESTAMP,
    
    -- Error Details
    error_code INTEGER,
    error_message TEXT,
    affected_url TEXT,
    response_time INTEGER,
    
    -- Explainability (stored as JSON)
    root_cause_hints TEXT, -- JSON: { deployment_correlation, traffic_pattern, geographic_pattern }
    impact_assessment TEXT, -- JSON: { affected_users, revenue_impact, seo_impact, traffic_impact }
    similar_incidents_count INTEGER DEFAULT 0,
    
    -- Resolution
    resolved_at TIMESTAMP,
    resolution_time_seconds INTEGER,
    auto_resolved BOOLEAN DEFAULT FALSE,
    resolution_notes TEXT,
    
    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (website_id) REFERENCES websites(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_alert_incidents_website ON alert_incidents(website_id);
CREATE INDEX IF NOT EXISTS idx_alert_incidents_type ON alert_incidents(incident_type);
CREATE INDEX IF NOT EXISTS idx_alert_incidents_severity ON alert_incidents(severity);
CREATE INDEX IF NOT EXISTS idx_alert_incidents_detected ON alert_incidents(detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_alert_incidents_unresolved ON alert_incidents(resolved_at) WHERE resolved_at IS NULL;

-- ============================================
-- Deployment Tracking (for correlation)
-- ============================================
CREATE TABLE IF NOT EXISTS deployments (
    id TEXT PRIMARY KEY DEFAULT ('dep_' || lower(hex(randomblob(16)))),
    website_id TEXT NOT NULL,
    
    -- Deployment Details
    deployed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version TEXT,
    deployment_method TEXT, -- 'MANUAL', 'CI_CD', 'AUTO', 'ROLLBACK'
    triggered_by TEXT, -- User email or system
    
    -- Environment
    environment TEXT DEFAULT 'production', -- 'production', 'staging', 'development'
    
    -- Metadata
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (website_id) REFERENCES websites(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_deployments_website ON deployments(website_id);
CREATE INDEX IF NOT EXISTS idx_deployments_time ON deployments(deployed_at DESC);

-- ============================================
-- Traffic Snapshots (for impact assessment)
-- ============================================
CREATE TABLE IF NOT EXISTS traffic_snapshots (
    id TEXT PRIMARY KEY DEFAULT ('trf_' || lower(hex(randomblob(16)))),
    website_id TEXT NOT NULL,
    
    -- Page Information
    page_url TEXT NOT NULL,
    recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Traffic Metrics
    traffic_percentage REAL, -- % of total site traffic
    page_views_count INTEGER DEFAULT 0,
    unique_visitors_count INTEGER DEFAULT 0,
    
    -- Importance Classification
    is_revenue_page BOOLEAN DEFAULT FALSE,
    seo_importance TEXT CHECK (seo_importance IN ('HIGH', 'MEDIUM', 'LOW')),
    
    -- Revenue Estimation
    estimated_revenue_per_day REAL,
    conversion_rate REAL,
    
    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (website_id) REFERENCES websites(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_traffic_snapshots_website ON traffic_snapshots(website_id);
CREATE INDEX IF NOT EXISTS idx_traffic_snapshots_page ON traffic_snapshots(page_url);
CREATE INDEX IF NOT EXISTS idx_traffic_snapshots_revenue ON traffic_snapshots(is_revenue_page) WHERE is_revenue_page = TRUE;
CREATE INDEX IF NOT EXISTS idx_traffic_snapshots_time ON traffic_snapshots(recorded_at DESC);

-- ============================================
-- Alert Subscribers (for notification routing)
-- ============================================
CREATE TABLE IF NOT EXISTS alert_subscribers (
    id TEXT PRIMARY KEY DEFAULT ('sub_' || lower(hex(randomblob(16)))),
    website_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    
    -- Subscription Preferences
    incident_types TEXT, -- JSON array: ['DOWNTIME', 'BROKEN_LINK']
    min_severity TEXT DEFAULT 'MEDIUM', -- Only alert if >= this severity
    
    -- Channels
    email_enabled BOOLEAN DEFAULT TRUE,
    sms_enabled BOOLEAN DEFAULT FALSE,
    slack_enabled BOOLEAN DEFAULT FALSE,
    
    -- Contact Info
    email_address TEXT,
    phone_number TEXT,
    slack_webhook_url TEXT,
    
    -- Filtering
    quiet_hours_start TEXT, -- HH:MM format
    quiet_hours_end TEXT,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (website_id) REFERENCES websites(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_alert_subscribers_website ON alert_subscribers(website_id);
CREATE INDEX IF NOT EXISTS idx_alert_subscribers_user ON alert_subscribers(user_id);
