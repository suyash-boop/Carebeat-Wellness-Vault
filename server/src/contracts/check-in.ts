import { z } from 'zod';

/**
 * "How do you feel today?" answers. Mirrored in the app
 * (app/src/features/check-in/feelings.ts); keep both lists in sync.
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
export const FEELINGS = [...MOOD_FEELINGS, ...BODY_FEELINGS] as const;
export type Feeling = (typeof FEELINGS)[number];

/** Plain words for the AI context, which is written in English. */
export const FEELING_WORDS: Record<Feeling, string> = {
  great: 'great',
  fine: 'fine',
  calm: 'calm',
  tired: 'tired',
  anxious: 'anxious',
  low: 'low or sad',
  irritable: 'irritable',
  palpitations: 'racing or fluttering heartbeat',
  breathless: 'short of breath',
  dizzy: 'dizzy',
  swollen_feet: 'swollen feet or ankles',
  slept_badly: 'slept badly',
  low_energy: 'low energy',
  chest_pain: 'chest pain or pressure',
};

export const LOCAL_DAY = z.iso.date();

export const SaveCheckInSchema = z.strictObject({
  /** The patient's local calendar day. */
  day: LOCAL_DAY,
  feelings: z.array(z.enum(FEELINGS)).min(1).max(FEELINGS.length),
});
