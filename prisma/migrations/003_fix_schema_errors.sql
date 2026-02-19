-- Add missing fields to database schema
-- Run this migration after stopping the dev server

-- Add errorMessage to UptimeCheck
ALTER TABLE "UptimeCheck" ADD COLUMN IF NOT EXISTS "errorMessage" TEXT;

-- Add incidentType to Incident  
ALTER TABLE "Incident" ADD COLUMN IF NOT EXISTS "incidentType" TEXT;

-- Add linksFound and errorMessage to CrawlJob
ALTER TABLE "CrawlJob" ADD COLUMN IF NOT EXISTS "linksFound" INTEGER DEFAULT 0;
ALTER TABLE "CrawlJob" ADD COLUMN IF NOT EXISTS "errorMessage" TEXT;

-- Create PlanTier enum
DO $$ BEGIN
    CREATE TYPE "PlanTier" AS ENUM ('FREE', 'BETA', 'BASIC', 'PRO', 'PREMIUM');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Convert planTier column in User table to use enum
ALTER TABLE "User" ALTER COLUMN "planTier" TYPE "PlanTier" USING "planTier"::"PlanTier";
ALTER TABLE "User" ALTER COLUMN "planTier" SET DEFAULT 'FREE'::"PlanTier";

-- Convert planTier column in PaymentRequest table to use enum  
ALTER TABLE "PaymentRequest" ALTER COLUMN "planTier" TYPE "PlanTier" USING "planTier"::"PlanTier";
