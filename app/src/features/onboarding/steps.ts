/** Profile steps after language + welcome, in order. Drives "Step X of Y" and navigation. */
export const PROFILE_STEPS = [
  '/about',
  '/health',
  '/care-note',
  '/medicines',
  '/contacts',
] as const;

export type ProfileStep = (typeof PROFILE_STEPS)[number];

export function stepNumber(step: ProfileStep): number {
  return PROFILE_STEPS.indexOf(step) + 1;
}

export function nextStep(step: ProfileStep): ProfileStep | null {
  return PROFILE_STEPS[PROFILE_STEPS.indexOf(step) + 1] ?? null;
}
