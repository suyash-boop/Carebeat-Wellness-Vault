-- CreateTable
CREATE TABLE "daily_check_ins" (
    "id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "feelings" TEXT[],
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "daily_check_ins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "daily_check_ins_profile_id_day_key" ON "daily_check_ins"("profile_id", "day");

-- AddForeignKey
ALTER TABLE "daily_check_ins" ADD CONSTRAINT "daily_check_ins_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;



-- Integrity checks (Prisma does not model these)
ALTER TABLE "daily_check_ins"
    -- An entry always records at least one feeling.
    ADD CONSTRAINT "daily_check_ins_feelings_check" CHECK (cardinality("feelings") >= 1);
