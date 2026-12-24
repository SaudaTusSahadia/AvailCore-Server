-- DropForeignKey
ALTER TABLE "Booking" DROP CONSTRAINT "Booking_serviceId_fkey";

-- AlterTable
ALTER TABLE "Booking" ALTER COLUMN "serviceId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Payment" ALTER COLUMN "paymentMethod" SET DEFAULT 'ΓÇö';

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "totpPendingExpiresAt" TIMESTAMP(3);

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE SET NULL ON UPDATE CASCADE;
