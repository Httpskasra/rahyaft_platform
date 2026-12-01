CREATE TABLE "RepairFeedback" (
    "repairCaseId" TEXT NOT NULL PRIMARY KEY,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "rating" INTEGER CHECK ("rating" BETWEEN 1 AND 5),
    "comment" TEXT CHECK (char_length("comment") <= 2000),
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RepairFeedback_response_check" CHECK (("submittedAt" IS NULL AND "rating" IS NULL AND "comment" IS NULL) OR ("submittedAt" IS NOT NULL AND "rating" IS NOT NULL)),
    CONSTRAINT "RepairFeedback_repairCaseId_fkey" FOREIGN KEY ("repairCaseId") REFERENCES "RepairCase"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "RepairFeedback_submittedAt_idx" ON "RepairFeedback"("submittedAt");
