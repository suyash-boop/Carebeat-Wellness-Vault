-- CreateEnum
CREATE TYPE "SosMode" AS ENUM ('test', 'live');

-- CreateEnum
CREATE TYPE "SosTrigger" AS ENUM ('get_help', 'assistant');

-- CreateEnum
CREATE TYPE "AlertChannel" AS ENUM ('call_emergency', 'call_contact');

-- CreateEnum
CREATE TYPE "AlertOutcome" AS ENUM ('dialer_opened', 'handed_off', 'unavailable');

-- CreateTable
CREATE TABLE "sos_incidents" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "mode" "SosMode" NOT NULL,
    "trigger" "SosTrigger" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sos_incidents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alert_attempts" (
    "id" UUID NOT NULL,
    "incident_id" UUID NOT NULL,
    "channel" "AlertChannel" NOT NULL,
    "contact_id" UUID,
    "outcome" "AlertOutcome" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alert_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sos_incidents_user_id_created_at_idx" ON "sos_incidents"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "sos_incidents_user_id_idempotency_key_key" ON "sos_incidents"("user_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "alert_attempts_incident_id_created_at_idx" ON "alert_attempts"("incident_id", "created_at");

-- AddForeignKey
ALTER TABLE "sos_incidents" ADD CONSTRAINT "sos_incidents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alert_attempts" ADD CONSTRAINT "alert_attempts_incident_id_fkey" FOREIGN KEY ("incident_id") REFERENCES "sos_incidents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alert_attempts" ADD CONSTRAINT "alert_attempts_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "emergency_contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;



-- Integrity checks (Prisma does not model these)
ALTER TABLE "alert_attempts"
    -- Only calls to a family contact reference one.
    ADD CONSTRAINT "alert_attempts_contact_check" CHECK ("contact_id" IS NULL OR "channel" = 'call_contact');
