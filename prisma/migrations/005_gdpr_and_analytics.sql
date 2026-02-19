-- Migration 005: GDPR email unsubscribe and Analytics PageView
-- Purpose: Add marketingEmailsEnabled for GDPR compliance and PageView model for analytics

-- Add marketingEmailsEnabled to User table
ALTER TABLE "User" 
  ADD COLUMN IF NOT EXISTS "marketingEmailsEnabled" BOOLEAN NOT NULL DEFAULT true;

-- Create PageView table for analytics tracking
CREATE TABLE IF NOT EXISTS "PageView" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "websiteId" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "referrer" TEXT,
  "userAgent" TEXT,
  "ipHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT "PageView_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE
);

-- Create indexes for PageView queries
CREATE INDEX IF NOT EXISTS "idx_pageview_website_created" 
  ON "PageView"("websiteId", "createdAt");

CREATE INDEX IF NOT EXISTS "idx_pageview_iphash" 
  ON "PageView"("ipHash");

COMMENT ON COLUMN "User"."marketingEmailsEnabled" IS 'GDPR: User preference for marketing emails';
COMMENT ON TABLE "PageView" IS 'Analytics page view tracking data';
