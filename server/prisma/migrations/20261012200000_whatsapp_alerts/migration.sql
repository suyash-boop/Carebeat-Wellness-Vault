-- AlterEnum
ALTER TYPE "AlertChannel" ADD VALUE 'whatsapp_contact';

-- A contact can now be reached by call or by WhatsApp. The column is compared
-- as text because a new enum value cannot be used in the transaction that adds it.
ALTER TABLE "alert_attempts" DROP CONSTRAINT "alert_attempts_contact_check";
ALTER TABLE "alert_attempts"
    ADD CONSTRAINT "alert_attempts_contact_check"
    CHECK ("contact_id" IS NULL OR "channel"::text IN ('call_contact', 'whatsapp_contact'));
