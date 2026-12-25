-- DropIndex
DROP INDEX "emergency_contacts_profile_id_idx";

-- DropIndex
DROP INDEX "medicines_profile_id_idx";

-- AlterTable
ALTER TABLE "emergency_contacts" ADD COLUMN     "client_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "medicines" ADD COLUMN     "client_id" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "emergency_contacts_profile_id_client_id_key" ON "emergency_contacts"("profile_id", "client_id");

-- CreateIndex
CREATE UNIQUE INDEX "medicines_profile_id_client_id_key" ON "medicines"("profile_id", "client_id");

