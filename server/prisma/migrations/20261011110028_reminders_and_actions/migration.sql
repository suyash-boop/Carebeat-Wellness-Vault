-- CreateEnum
CREATE TYPE "reminder_repeat" AS ENUM ('daily');

-- CreateEnum
CREATE TYPE "action_type" AS ENUM ('medicine_reminder');

-- CreateEnum
CREATE TYPE "action_status" AS ENUM ('pending', 'confirmed', 'cancelled');

-- CreateTable
CREATE TABLE "reminders" (
    "id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "medicine_id" UUID NOT NULL,
    "local_time" VARCHAR(5) NOT NULL,
    "timezone" TEXT NOT NULL,
    "repeat" "reminder_repeat" NOT NULL DEFAULT 'daily',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "reminders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pending_actions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "action_type" NOT NULL,
    "arguments" JSONB NOT NULL,
    "confirmation_token_hash" TEXT NOT NULL,
    "status" "action_status" NOT NULL DEFAULT 'pending',
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "confirmed_at" TIMESTAMPTZ(3),
    "result_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pending_actions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reminders_profile_id_idx" ON "reminders"("profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "reminders_medicine_id_local_time_key" ON "reminders"("medicine_id", "local_time");

-- CreateIndex
CREATE UNIQUE INDEX "pending_actions_confirmation_token_hash_key" ON "pending_actions"("confirmation_token_hash");

-- CreateIndex
CREATE INDEX "pending_actions_user_id_idx" ON "pending_actions"("user_id");

-- AddForeignKey
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_medicine_id_fkey" FOREIGN KEY ("medicine_id") REFERENCES "medicines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pending_actions" ADD CONSTRAINT "pending_actions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Integrity checks (backstop for API-level validation; Prisma does not model these)
ALTER TABLE "reminders"
    ADD CONSTRAINT "reminders_local_time_check" CHECK ("local_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
