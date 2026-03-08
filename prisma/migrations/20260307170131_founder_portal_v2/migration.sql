-- AlterTable
ALTER TABLE "FounderAuditLog" ADD COLUMN     "targetType" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "churnRisk" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "founderNote" TEXT,
ADD COLUMN     "lastActiveAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "KillSwitch" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "changedBy" TEXT NOT NULL DEFAULT 'system',

    CONSTRAINT "KillSwitch_pkey" PRIMARY KEY ("id")
);
