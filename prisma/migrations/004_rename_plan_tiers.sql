-- Migration to rename PlanTier enum values to match new naming convention
-- This migration handles the renaming: BASIC -> SOLO, PRO -> FREELANCER, PREMIUM -> AGENCY

-- Step 1: Create temporary new enum type with all values (old + new)
CREATE TYPE "PlanTier_new" AS ENUM ('FREE', 'STARTER', 'BETA', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE', 'BASIC', 'PRO', 'PREMIUM');

-- Step 2: Alter User table to use new enum (with type casting)
ALTER TABLE "User" ALTER COLUMN "planTier" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "planTier" TYPE "PlanTier_new" USING ("planTier"::text::"PlanTier_new");
ALTER TABLE "User" ALTER COLUMN "planTier" SET DEFAULT 'FREE'::"PlanTier_new";

-- Step 3: Alter PaymentRequest table to use new enum
ALTER TABLE "PaymentRequest" ALTER COLUMN "planTier" TYPE "PlanTier_new" USING ("planTier"::text::"PlanTier_new");

-- Step 4: Update existing records to use new plan names
UPDATE "User" SET "planTier" = 'SOLO' WHERE "planTier" = 'BASIC';
UPDATE "User" SET "planTier" = 'FREELANCER' WHERE "planTier" = 'PRO';
UPDATE "User" SET "planTier" = 'AGENCY' WHERE "planTier" = 'PREMIUM';

UPDATE "PaymentRequest" SET "planTier" = 'SOLO' WHERE "planTier" = 'BASIC';
UPDATE "PaymentRequest" SET "planTier" = 'FREELANCER' WHERE "planTier" = 'PRO';
UPDATE "PaymentRequest" SET "planTier" = 'AGENCY' WHERE "planTier" = 'PREMIUM';

-- Step 5: Drop old enum type
DROP TYPE "PlanTier";

-- Step 6: Rename new enum to original name
ALTER TYPE "PlanTier_new" RENAME TO "PlanTier";
