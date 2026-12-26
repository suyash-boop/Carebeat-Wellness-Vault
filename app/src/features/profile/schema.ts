/**
 * Patient profile model and form validation.
 *
 * Everything here is self-reported by the patient.
 * Field names mirror the planned API models so the
 * local profile can later sync to the backend without reshaping.
 *
 * Validation messages are i18n keys from `validation.*`, rendered by the UI.
 */
import { z } from 'zod';

import { normalizeIndianMobile } from '@/lib/phone';

export const SEXES = ['female', 'male', 'other', 'prefer_not_to_say'] as const;
export type Sex = (typeof SEXES)[number];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const CONDITIONS = [
  'heart_attack',
  'angioplasty',
  'stent',
  'bypass',
  'pacemaker_icd',
  'arrhythmia',
  'heart_failure',
  'hypertension',
  'diabetes',
  'high_cholesterol',
] as const;
export type Condition = (typeof CONDITIONS)[number];

/** Fixed daily slots: simpler than a time picker for older users, and reminder-ready. */
export const MEDICINE_SLOTS = [
  { id: 'morning', time: '08:00' },
  { id: 'afternoon', time: '14:00' },
  { id: 'evening', time: '18:00' },
  { id: 'night', time: '21:00' },
] as const;
export type MedicineSlot = (typeof MEDICINE_SLOTS)[number]['id'];

export const ValidationError = {
  required: 'validation.required',
  tooLong: 'validation.tooLong',
  ageRange: 'validation.ageRange',
  heightRange: 'validation.heightRange',
  weightRange: 'validation.weightRange',
  phoneInvalid: 'validation.phoneInvalid',
  slotsRequired: 'validation.slotsRequired',
  consentRequired: 'validation.consentRequired',
} as const;
export type ValidationErrorKey = (typeof ValidationError)[keyof typeof ValidationError];

const E = ValidationError;

const requiredText = (max: number) => z.string().trim().min(1, E.required).max(max, E.tooLong);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, E.tooLong)
    .transform((value) => value || undefined);

const requiredInt = (min: number, max: number, message: ValidationErrorKey) =>
  z
    .string()
    .trim()
    .min(1, E.required)
    .transform(Number)
    .pipe(z.number(message).int(message).min(min, message).max(max, message));

const optionalNumber = (min: number, max: number, message: ValidationErrorKey) =>
  z
    .string()
    .trim()
    .transform((value) => (value === '' ? undefined : Number(value)))
    .pipe(z.number(message).min(min, message).max(max, message).optional());

// --- Form schemas: raw input strings in, clean typed values out ---------------

export const basicsFormSchema = z.object({
  preferredName: requiredText(40),
  age: requiredInt(18, 110, E.ageRange),
  sex: z.enum(SEXES, E.required),
  heightCm: requiredInt(100, 230, E.heightRange),
  weightKg: optionalNumber(25, 250, E.weightRange),
  bloodGroup: z
    .enum(BLOOD_GROUPS)
    .nullable()
    .transform((value) => value ?? undefined),
});
export type Basics = z.output<typeof basicsFormSchema>;

export const healthFormSchema = z.object({
  conditions: z.array(z.enum(CONDITIONS)),
  heartAttackApproxDate: optionalText(40),
  otherConditions: optionalText(200),
  allergies: optionalText(300),
});
export type Health = z.output<typeof healthFormSchema>;

export const careNoteSchema = optionalText(600);

export const medicineFormSchema = z.object({
  displayName: requiredText(60),
  doseLabel: optionalText(40),
  slots: z.array(z.enum(MEDICINE_SLOTS.map((slot) => slot.id))).min(1, E.slotsRequired),
});
export type MedicineDraft = z.output<typeof medicineFormSchema>;

export const contactFormSchema = z.object({
  name: requiredText(40),
  relationship: requiredText(30),
  phone: z.string().transform((value, ctx) => {
    const normalized = normalizeIndianMobile(value);
    if (!normalized) {
      ctx.addIssue({ code: 'custom', message: E.phoneInvalid });
      return z.NEVER;
    }
    return normalized;
  }),
  consent: z.literal(true, E.consentRequired),
});
export type ContactDraft = z.output<typeof contactFormSchema>;

// --- Form state (raw, as typed by the user) -----------------------------------

export type BasicsForm = {
  preferredName: string;
  age: string;
  sex: Sex | null;
  heightCm: string;
  weightKg: string;
  bloodGroup: BloodGroup | null;
};

export type HealthForm = {
  conditions: Condition[];
  heartAttackApproxDate: string;
  otherConditions: string;
  allergies: string;
};

export type MedicineForm = {
  displayName: string;
  doseLabel: string;
  slots: MedicineSlot[];
};

export type ContactForm = {
  name: string;
  relationship: string;
  phone: string;
  consent: boolean;
};

// --- Stored records ----------------------------------------------------------

export type Medicine = MedicineDraft & { id: string };

export type EmergencyContact = Omit<ContactDraft, 'consent'> & {
  id: string;
  /** When the patient confirmed this person agreed to be contacted. */
  consentConfirmedAt: string;
};

/** First error key per top-level field, for inline display. */
export type FieldErrors<T> = Partial<Record<keyof T, ValidationErrorKey>>;

export function toFieldErrors<T>(error: z.ZodError): FieldErrors<T> {
  const errors: FieldErrors<T> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof T | undefined;
    if (field !== undefined && !(field in errors)) {
      errors[field] = issue.message as ValidationErrorKey;
    }
  }
  return errors;
}

export function slotTime(slot: MedicineSlot): string {
  return MEDICINE_SLOTS.find((item) => item.id === slot)?.time ?? '00:00';
}
