-- Add scan result tracking fields to Website table
ALTER TABLE "Website" 
ADD COLUMN "lastScanTotal" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastScanWorking" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastScanBroken" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastScanAt" TIMESTAMP(3);
