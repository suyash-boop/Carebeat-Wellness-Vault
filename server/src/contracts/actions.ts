/**
 * Prepare → confirm action contracts.
 * Every argument is validated and allow-listed; unknown fields are rejected.
 */
import { z } from 'zod';

export const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export const TimeZoneSchema = z.string().max(64).refine(isValidTimeZone, 'Unknown time zone');

export const MedicineReminderArgsSchema = z.strictObject({
  medicineId: z.uuid(),
  /** 24-hour "HH:mm" wall-clock time. */
  time: z.string().regex(TIME_24H),
  timezone: TimeZoneSchema,
});
export type MedicineReminderArgs = z.infer<typeof MedicineReminderArgsSchema>;

export const PrepareActionSchema = z.discriminatedUnion('intent', [
  z.strictObject({
    intent: z.literal('medicine_reminder'),
    language: z.enum(['en', 'hi']).default('en'),
    arguments: MedicineReminderArgsSchema,
  }),
]);

export const ConfirmActionSchema = z.strictObject({
  confirmationToken: z.string().min(20).max(200),
});

export type ReminderMedicine = {
  id: string;
  clientId: string;
  displayName: string;
  doseLabel?: string;
};

export type ReminderOutput = {
  id: string;
  medicine: ReminderMedicine;
  time: string;
  timezone: string;
  repeat: 'daily';
  enabled: boolean;
};

/** What the app needs to show an exact confirmation screen. No side effect has happened yet. */
export type PreparedAction = {
  actionId: string;
  type: 'medicine_reminder';
  summary: string;
  confirmationToken: string;
  expiresAt: string;
  details: {
    medicine: ReminderMedicine;
    time: string;
    timezone: string;
    repeat: 'daily';
  };
};

export type ConfirmedAction = {
  status: 'saved';
  /** True when this action had already been confirmed (e.g. a double tap). */
  alreadyConfirmed: boolean;
  reminder: ReminderOutput;
};
