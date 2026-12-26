/**
 * "How do you feel today?" options. Mirrors FEELINGS in
 * server/src/contracts/check-in.ts; keep both lists in sync.
 */
export const MOOD_FEELINGS = [
  'great',
  'fine',
  'calm',
  'tired',
  'anxious',
  'low',
  'irritable',
] as const;
export const BODY_FEELINGS = [
  'palpitations',
  'breathless',
  'dizzy',
  'swollen_feet',
  'slept_badly',
  'low_energy',
  'chest_pain',
] as const;

export type Feeling = (typeof MOOD_FEELINGS)[number] | (typeof BODY_FEELINGS)[number];

/** Possible emergency symptoms: choosing one shows "Call 112" straight away. */
export const URGENT_FEELINGS: readonly Feeling[] = ['chest_pain'];
/** Worth telling a doctor about, and urgent if severe or new. */
export const CAUTION_FEELINGS: readonly Feeling[] = ['palpitations', 'breathless', 'dizzy'];

export const ALL_FEELINGS: readonly Feeling[] = [...MOOD_FEELINGS, ...BODY_FEELINGS];
