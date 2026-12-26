import type { Basics, Health, MedicineDraft } from '@/features/profile/schema';

/**
 * Fictional demo patient. Not a real person.
 *
 * Deliberately has NO emergency contacts: phone numbers must never be
 * hardcoded. Add consenting team members through the contacts step instead.
 */
export const DEMO_PROFILE: {
  basics: Basics;
  health: Health;
  careNote: string;
  medicines: MedicineDraft[];
} = {
  basics: {
    preferredName: 'Meera',
    age: 64,
    sex: 'female',
    heightCm: 158,
    weightKg: 62,
    bloodGroup: 'B+',
  },
  health: {
    conditions: ['heart_attack', 'stent', 'hypertension'],
    heartAttackApproxDate: 'March 2026',
    otherConditions: undefined,
    allergies: undefined,
  },
  careNote:
    'Low-salt diet. Avoid heavy exertion until my follow-up visit. Take medicines after food.',
  medicines: [
    { displayName: 'Aspirin', doseLabel: '75 mg', slots: ['morning'] },
    { displayName: 'Atorvastatin', doseLabel: '40 mg', slots: ['night'] },
  ],
};

/** Whether demo-only affordances (like "Use demo profile") should be shown. */
export const isDemoModeEnabled = __DEV__ || process.env.EXPO_PUBLIC_DEMO_MODE === 'true';
