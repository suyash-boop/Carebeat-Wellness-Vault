/**
 * Wire contract for the patient profile. Mirrors the app's local profile
 * (app/src/features/profile/schema.ts) so a full onboarding snapshot
 * can be sent as-is. Unknown fields are rejected.
 */
import { z } from 'zod';

export const LANGUAGES = ['en', 'hi'] as const;
export const SEXES = ['female', 'male', 'other', 'prefer_not_to_say'] as const;
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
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
export const MEDICINE_SLOTS = ['morning', 'afternoon', 'evening', 'night'] as const;

const text = (max: number) => z.string().trim().min(1).max(max);
const clientId = z.string().trim().min(1).max(64);

export const BasicsSchema = z.strictObject({
  preferredName: text(40),
  age: z.int().min(18).max(110),
  sex: z.enum(SEXES),
  heightCm: z.int().min(100).max(230),
  weightKg: z.number().min(25).max(250).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
});

export const HealthSchema = z.strictObject({
  conditions: z.array(z.enum(CONDITIONS)).max(CONDITIONS.length),
  heartAttackApproxDate: text(40).optional(),
  otherConditions: text(200).optional(),
  allergies: text(300).optional(),
});

export const MedicineSchema = z.strictObject({
  clientId,
  displayName: text(60),
  doseLabel: text(40).optional(),
  slots: z.array(z.enum(MEDICINE_SLOTS)).min(1).max(MEDICINE_SLOTS.length),
});

export const EmergencyContactSchema = z.strictObject({
  clientId,
  name: text(40),
  relationship: text(30),
  /** E.164 Indian mobile, as normalised by the app. */
  phone: z.string().regex(/^\+91[6-9]\d{9}$/, 'Must be an Indian mobile number in E.164 format'),
  consentConfirmedAt: z.iso.datetime(),
});

export const ProfileSchema = z.strictObject({
  language: z.enum(LANGUAGES),
  isDemo: z.boolean(),
  basics: BasicsSchema,
  health: HealthSchema,
  careNote: text(600).optional(),
  medicines: z.array(MedicineSchema).max(30),
  contacts: z.array(EmergencyContactSchema).max(10),
});

export type ProfileInput = z.infer<typeof ProfileSchema>;

/** What the API returns: the same shape, plus server ids and a sync timestamp. */
export type ProfileOutput = Omit<ProfileInput, 'medicines' | 'contacts'> & {
  medicines: (ProfileInput['medicines'][number] & { id: string })[];
  contacts: (ProfileInput['contacts'][number] & { id: string })[];
  updatedAt: string;
};
