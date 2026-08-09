-- Phase 2: Stay + Traveller (guest access / PIN / folio)

CREATE TYPE "StayStatus" AS ENUM ('upcoming', 'checked_in', 'checked_out');

CREATE TABLE "Traveller" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "languages" TEXT[] NOT NULL,
    "homeCity" TEXT,
    "avatarUrl" TEXT,
    "bio" TEXT,
    "interests" JSONB,
    "deskNotes" TEXT,
    "tags" JSONB,
    "blacklisted" BOOLEAN NOT NULL DEFAULT false,
    "blacklistReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Traveller_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Stay" (
    "id" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "travellerId" TEXT NOT NULL,
    "roomId" TEXT,
    "bedId" TEXT,
    "checkIn" TIMESTAMP(3) NOT NULL,
    "checkOut" TIMESTAMP(3) NOT NULL,
    "status" "StayStatus" NOT NULL DEFAULT 'upcoming',
    "hideRoomFromGuest" BOOLEAN NOT NULL DEFAULT false,
    "demoPin" TEXT NOT NULL DEFAULT '',
    "accessExpiresAt" TIMESTAMP(3) NOT NULL,
    "totalCharge" DOUBLE PRECISION,
    "paidAmount" DOUBLE PRECISION,
    "paymentStatus" TEXT,
    "folioNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Stay_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Stay_hostelId_demoPin_idx" ON "Stay"("hostelId", "demoPin");
CREATE INDEX "Stay_hostelId_status_idx" ON "Stay"("hostelId", "status");
CREATE INDEX "Stay_travellerId_idx" ON "Stay"("travellerId");

ALTER TABLE "Stay" ADD CONSTRAINT "Stay_hostelId_fkey" FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Stay" ADD CONSTRAINT "Stay_travellerId_fkey" FOREIGN KEY ("travellerId") REFERENCES "Traveller"("id") ON DELETE CASCADE ON UPDATE CASCADE;
