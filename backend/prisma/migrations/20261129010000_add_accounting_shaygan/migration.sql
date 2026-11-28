-- CreateEnum
CREATE TYPE "AccountingOperationStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED');

-- CreateTable
CREATE TABLE "AccountingOperation" (
    "id" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "status" "AccountingOperationStatus" NOT NULL DEFAULT 'PENDING',
    "response" JSONB,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "AccountingOperation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AccountingOperation_idempotencyKey_key" ON "AccountingOperation"("idempotencyKey");

-- CreateIndex
CREATE INDEX "AccountingOperation_status_createdAt_idx" ON "AccountingOperation"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AccountingOperation_operation_createdAt_idx" ON "AccountingOperation"("operation", "createdAt");

-- CreateIndex
CREATE INDEX "AccountingOperation_requestedById_createdAt_idx" ON "AccountingOperation"("requestedById", "createdAt");
