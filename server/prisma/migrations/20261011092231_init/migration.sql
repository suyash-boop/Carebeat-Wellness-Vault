-- CreateEnum
CREATE TYPE "language" AS ENUM ('en', 'hi');

-- CreateEnum
CREATE TYPE "sex" AS ENUM ('female', 'male', 'other', 'prefer_not_to_say');

-- CreateEnum
CREATE TYPE "blood_group" AS ENUM ('A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG');

-- CreateEnum
CREATE TYPE "condition_code" AS ENUM ('heart_attack', 'angioplasty', 'stent', 'bypass', 'pacemaker_icd', 'arrhythmia', 'heart_failure', 'hypertension', 'diabetes', 'high_cholesterol');

-- CreateEnum
CREATE TYPE "data_source" AS ENUM ('self_reported', 'user_entered');

-- CreateEnum
CREATE TYPE "medicine_slot" AS ENUM ('morning', 'afternoon', 'evening', 'night');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "device_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_used_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(3),

    CONSTRAINT "device_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "preferred_name" TEXT NOT NULL,
    "language" "language" NOT NULL DEFAULT 'en',
    "birth_year" SMALLINT NOT NULL,
    "sex" "sex" NOT NULL,
    "height_cm" SMALLINT NOT NULL,
    "weight_kg" DECIMAL(5,1),
    "blood_group" "blood_group",
    "heart_attack_approx_date" TEXT,
    "other_conditions" TEXT,
    "allergies" TEXT,
    "consent_version" TEXT,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "patient_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conditions" (
    "id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "code" "condition_code" NOT NULL,
    "source" "data_source" NOT NULL DEFAULT 'self_reported',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conditions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "care_notes" (
    "id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "note" TEXT NOT NULL,
    "source" "data_source" NOT NULL DEFAULT 'user_entered',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "care_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medicines" (
    "id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "display_name" TEXT NOT NULL,
    "dose_label" TEXT,
    "slots" "medicine_slot"[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "medicines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emergency_contacts" (
    "id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "phone_encrypted" TEXT NOT NULL,
    "consent_confirmed_at" TIMESTAMPTZ(3) NOT NULL,
    "test_only" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "emergency_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "device_tokens_token_hash_key" ON "device_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "device_tokens_user_id_idx" ON "device_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "patient_profiles_user_id_key" ON "patient_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "conditions_profile_id_code_key" ON "conditions"("profile_id", "code");

-- CreateIndex
CREATE INDEX "care_notes_profile_id_idx" ON "care_notes"("profile_id");

-- CreateIndex
CREATE INDEX "medicines_profile_id_idx" ON "medicines"("profile_id");

-- CreateIndex
CREATE INDEX "emergency_contacts_profile_id_idx" ON "emergency_contacts"("profile_id");

-- AddForeignKey
ALTER TABLE "device_tokens" ADD CONSTRAINT "device_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_profiles" ADD CONSTRAINT "patient_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conditions" ADD CONSTRAINT "conditions_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "care_notes" ADD CONSTRAINT "care_notes_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medicines" ADD CONSTRAINT "medicines_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_contacts" ADD CONSTRAINT "emergency_contacts_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Integrity checks (backstop for API-level validation; Prisma does not model these)
ALTER TABLE "patient_profiles"
    ADD CONSTRAINT "patient_profiles_birth_year_check" CHECK ("birth_year" BETWEEN 1900 AND 2100),
    ADD CONSTRAINT "patient_profiles_height_cm_check" CHECK ("height_cm" BETWEEN 100 AND 230),
    ADD CONSTRAINT "patient_profiles_weight_kg_check" CHECK ("weight_kg" IS NULL OR "weight_kg" BETWEEN 25 AND 250);

ALTER TABLE "medicines"
    ALTER COLUMN "slots" SET NOT NULL,
    ADD CONSTRAINT "medicines_slots_not_empty_check" CHECK (cardinality("slots") >= 1);
