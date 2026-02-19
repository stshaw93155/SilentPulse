-- Migration: Add queue metadata fields to Website and UptimeCheck models
-- Purpose: Track BullMQ job IDs and execution metrics for queue-based monitoring

ALTER TABLE "Website"
ADD COLUMN IF NOT EXISTS "lastJobId" TEXT,
ADD COLUMN IF NOT EXISTS "nextCheckAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "avgCheckTime" INTEGER,
ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN IF NOT EXISTS "lastChecked" TIMESTAMP(3);

ALTER TABLE "UptimeCheck"
ADD COLUMN IF NOT EXISTS "jobId" TEXT,
ADD COLUMN IF NOT EXISTS "executionTime" INTEGER;

COMMENT ON COLUMN "Website"."lastJobId" IS 'BullMQ job ID for latest scheduled check';
COMMENT ON COLUMN "Website"."nextCheckAt" IS 'When the next check is scheduled';
COMMENT ON COLUMN "Website"."avgCheckTime" IS 'Average execution time in milliseconds';
COMMENT ON COLUMN "Website"."status" IS 'Website status: ACTIVE, DOWN, PAUSED';
COMMENT ON COLUMN "Website"."lastChecked" IS 'Last successful check time';
COMMENT ON COLUMN "UptimeCheck"."jobId" IS 'BullMQ job ID for traceability';
COMMENT ON COLUMN "UptimeCheck"."executionTime" IS 'How long the check took (ms)';
