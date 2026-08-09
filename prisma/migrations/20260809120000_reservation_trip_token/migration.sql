-- Add sales-demo trip link + guest email on Reservation

ALTER TABLE "Reservation" ADD COLUMN IF NOT EXISTS "tripToken" TEXT;
ALTER TABLE "Reservation" ADD COLUMN IF NOT EXISTS "guestEmail" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "Reservation_tripToken_key" ON "Reservation"("tripToken");
