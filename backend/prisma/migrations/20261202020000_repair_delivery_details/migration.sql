ALTER TABLE "RepairCase" ADD COLUMN "companySerialNumber" TEXT, ADD COLUMN "accessories" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "RepairCase" ADD CONSTRAINT "RepairCase_accessories_array" CHECK (jsonb_typeof("accessories") = 'array');
CREATE TABLE "RepairDeliveryPod" (
 "repairCaseId" TEXT PRIMARY KEY REFERENCES "RepairCase"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "digest" TEXT, "mobile" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "sentAt" TIMESTAMP(3) NOT NULL,
 "attempts" INTEGER NOT NULL DEFAULT 0 CHECK ("attempts" >= 0), "windowStart" TIMESTAMP(3) NOT NULL,
 "sendCount" INTEGER NOT NULL DEFAULT 1 CHECK ("sendCount" >= 1), "verifiedAt" TIMESTAMP(3), "verifiedById" TEXT
);
