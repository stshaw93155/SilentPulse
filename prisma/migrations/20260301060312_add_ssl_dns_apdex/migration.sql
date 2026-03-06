/*
  Warnings:

  - The values [BASIC,PRO,PREMIUM] on the enum `PlanTier` will be removed. If these variants are still used in the database, this will fail.
  - A unique constraint covering the columns `[statusPageSlug]` on the table `Website` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PlanTier_new" AS ENUM ('FREE', 'STARTER', 'BETA', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE');
ALTER TABLE "User" ALTER COLUMN "planTier" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "planTier" TYPE "PlanTier_new" USING ("planTier"::text::"PlanTier_new");
ALTER TABLE "PaymentRequest" ALTER COLUMN "planTier" TYPE "PlanTier_new" USING ("planTier"::text::"PlanTier_new");
ALTER TYPE "PlanTier" RENAME TO "PlanTier_old";
ALTER TYPE "PlanTier_new" RENAME TO "PlanTier";
DROP TYPE "PlanTier_old";
ALTER TABLE "User" ALTER COLUMN "planTier" SET DEFAULT 'FREE';
COMMIT;

-- AlterTable
ALTER TABLE "BrokenLink" ADD COLUMN     "checkCount" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "context" TEXT,
ADD COLUMN     "firstBrokenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "UptimeCheck" ADD COLUMN     "executionTime" INTEGER,
ADD COLUMN     "jobId" TEXT,
ADD COLUMN     "region" TEXT NOT NULL DEFAULT 'global',
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'UP';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "marketingEmailsEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "twoFactorSecret" TEXT;

-- AlterTable
ALTER TABLE "Website" ADD COLUMN     "avgCheckTime" INTEGER,
ADD COLUMN     "lastChecked" TIMESTAMP(3),
ADD COLUMN     "lastDeepScanAt" TIMESTAMP(3),
ADD COLUMN     "lastJobId" TEXT,
ADD COLUMN     "lastScanAt" TIMESTAMP(3),
ADD COLUMN     "lastScanBroken" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastScanTotal" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastScanWorking" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "nextCheckAt" TIMESTAMP(3),
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "statusPageSlug" TEXT,
ALTER COLUMN "checkInterval" SET DEFAULT 5;

-- CreateTable
CREATE TABLE "CachedLink" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "linkText" TEXT,
    "linkType" TEXT NOT NULL,
    "isWorking" BOOLEAN NOT NULL DEFAULT true,
    "statusCode" INTEGER,
    "errorType" TEXT,
    "lastCheckedAt" TIMESTAMP(3),
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CachedLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PageView" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "referrer" TEXT,
    "userAgent" TEXT,
    "ipHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PageView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlertIncident" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "incidentType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "firstSeenAt" TIMESTAMP(3),
    "lastSeenAt" TIMESTAMP(3),
    "errorCode" INTEGER,
    "errorMessage" TEXT,
    "affectedUrl" TEXT,
    "responseTime" INTEGER,
    "rootCauseHints" TEXT,
    "impactAssessment" TEXT,
    "similarIncidentsCount" INTEGER NOT NULL DEFAULT 0,
    "resolvedAt" TIMESTAMP(3),
    "resolutionTimeSeconds" INTEGER,
    "autoResolved" BOOLEAN NOT NULL DEFAULT false,
    "resolutionNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AlertIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Deployment" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "deployedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" TEXT,
    "deploymentMethod" TEXT,
    "triggeredBy" TEXT,
    "environment" TEXT NOT NULL DEFAULT 'production',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Deployment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrafficSnapshot" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "pageUrl" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trafficPercentage" DOUBLE PRECISION,
    "pageViewsCount" INTEGER NOT NULL DEFAULT 0,
    "uniqueVisitorsCount" INTEGER NOT NULL DEFAULT 0,
    "isRevenuePage" BOOLEAN NOT NULL DEFAULT false,
    "seoImportance" TEXT,
    "estimatedRevenuePerDay" DOUBLE PRECISION,
    "conversionRate" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrafficSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlertSubscriber" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "incidentTypes" TEXT,
    "minSeverity" TEXT NOT NULL DEFAULT 'MEDIUM',
    "emailEnabled" BOOLEAN NOT NULL DEFAULT true,
    "smsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "slackEnabled" BOOLEAN NOT NULL DEFAULT false,
    "emailAddress" TEXT,
    "phoneNumber" TEXT,
    "slackWebhookUrl" TEXT,
    "quietHoursStart" TEXT,
    "quietHoursEnd" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AlertSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegionalHealth" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "isHealthy" BOOLEAN NOT NULL DEFAULT true,
    "lastCheckAt" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "lastFailureAt" TIMESTAMP(3),
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
    "consecutiveSuccesses" INTEGER NOT NULL DEFAULT 0,
    "avgResponseTime" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegionalHealth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SslCheck" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "isValid" BOOLEAN NOT NULL,
    "daysRemaining" INTEGER,
    "issuer" TEXT,
    "validFrom" TIMESTAMP(3),
    "validTo" TIMESTAMP(3),
    "errorMessage" TEXT,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SslCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DnsCheck" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "resolvedIps" TEXT NOT NULL,
    "expectedIps" TEXT,
    "isMatch" BOOLEAN NOT NULL DEFAULT true,
    "resolveTimeMs" INTEGER,
    "errorMessage" TEXT,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DnsCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApdexScore" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "satisfied" INTEGER NOT NULL,
    "tolerating" INTEGER NOT NULL,
    "frustrated" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApdexScore_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CachedLink_websiteId_isWorking_idx" ON "CachedLink"("websiteId", "isWorking");

-- CreateIndex
CREATE UNIQUE INDEX "CachedLink_websiteId_url_key" ON "CachedLink"("websiteId", "url");

-- CreateIndex
CREATE INDEX "PageView_websiteId_createdAt_idx" ON "PageView"("websiteId", "createdAt");

-- CreateIndex
CREATE INDEX "PageView_ipHash_idx" ON "PageView"("ipHash");

-- CreateIndex
CREATE INDEX "RegionalHealth_websiteId_idx" ON "RegionalHealth"("websiteId");

-- CreateIndex
CREATE INDEX "RegionalHealth_region_idx" ON "RegionalHealth"("region");

-- CreateIndex
CREATE UNIQUE INDEX "RegionalHealth_websiteId_region_key" ON "RegionalHealth"("websiteId", "region");

-- CreateIndex
CREATE INDEX "SslCheck_websiteId_checkedAt_idx" ON "SslCheck"("websiteId", "checkedAt");

-- CreateIndex
CREATE INDEX "DnsCheck_websiteId_checkedAt_idx" ON "DnsCheck"("websiteId", "checkedAt");

-- CreateIndex
CREATE INDEX "ApdexScore_websiteId_periodStart_idx" ON "ApdexScore"("websiteId", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "ApdexScore_websiteId_periodStart_key" ON "ApdexScore"("websiteId", "periodStart");

-- CreateIndex
CREATE INDEX "BrokenLink_websiteId_isResolved_idx" ON "BrokenLink"("websiteId", "isResolved");

-- CreateIndex
CREATE INDEX "BrokenLink_url_idx" ON "BrokenLink"("url");

-- CreateIndex
CREATE UNIQUE INDEX "Website_statusPageSlug_key" ON "Website"("statusPageSlug");

-- AddForeignKey
ALTER TABLE "CachedLink" ADD CONSTRAINT "CachedLink_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageView" ADD CONSTRAINT "PageView_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlertIncident" ADD CONSTRAINT "AlertIncident_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deployment" ADD CONSTRAINT "Deployment_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrafficSnapshot" ADD CONSTRAINT "TrafficSnapshot_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlertSubscriber" ADD CONSTRAINT "AlertSubscriber_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlertSubscriber" ADD CONSTRAINT "AlertSubscriber_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegionalHealth" ADD CONSTRAINT "RegionalHealth_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SslCheck" ADD CONSTRAINT "SslCheck_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DnsCheck" ADD CONSTRAINT "DnsCheck_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApdexScore" ADD CONSTRAINT "ApdexScore_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;
