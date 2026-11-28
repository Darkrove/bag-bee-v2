ALTER TABLE "Invoice"
ADD COLUMN "deliveryRequired" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "deliveredAt" TIMESTAMP(3),
ADD COLUMN "deliveryOtpHash" TEXT,
ADD COLUMN "deliveryOtpExpiresAt" TIMESTAMP(3),
ADD COLUMN "deliveryOtpAttempts" INTEGER NOT NULL DEFAULT 0;
