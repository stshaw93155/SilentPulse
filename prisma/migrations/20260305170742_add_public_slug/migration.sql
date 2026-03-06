/*
  Warnings:

  - A unique constraint covering the columns `[publicSlug]` on the table `Website` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Website" ADD COLUMN     "healthPageEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "monthlyRevenueEstimate" DOUBLE PRECISION,
ADD COLUMN     "profileSetAt" TIMESTAMP(3),
ADD COLUMN     "publicSlug" TEXT,
ADD COLUMN     "scanType" TEXT,
ADD COLUMN     "siteProfile" TEXT,
ADD COLUMN     "totalPages" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ConsoleError" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "pageUrl" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConsoleError_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessedWebhookEvent" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'completed',
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessedWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ConsoleError_websiteId_detectedAt_idx" ON "ConsoleError"("websiteId", "detectedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ConsoleError_websiteId_pageUrl_message_key" ON "ConsoleError"("websiteId", "pageUrl", "message");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessedWebhookEvent_eventId_key" ON "ProcessedWebhookEvent"("eventId");

-- CreateIndex
CREATE INDEX "ProcessedWebhookEvent_eventId_idx" ON "ProcessedWebhookEvent"("eventId");

-- CreateIndex
CREATE INDEX "ProcessedWebhookEvent_processedAt_idx" ON "ProcessedWebhookEvent"("processedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Website_publicSlug_key" ON "Website"("publicSlug");

-- AddForeignKey
ALTER TABLE "ConsoleError" ADD CONSTRAINT "ConsoleError_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;
