/**
 * Deterministic demo seed: one fictional
 * patient, matching the app's "Use demo profile" data. Safe to re-run.
 *
 * Deliberately seeds NO emergency contacts — real phone numbers must never be
 * hardcoded. Prints a fresh device token for calling the API as this patient.
 *
 *   npm run db:seed
 */
import { ProfileSchema, type ProfileInput } from '../src/contracts/profile.js';
import { db } from '../src/lib/db.js';
import { generateDeviceToken, hashToken } from '../src/lib/tokens.js';
import { saveProfile } from '../src/services/profile-service.js';

const DEMO_USER_ID = '01900000-0000-7000-8000-000000000001';

const DEMO_PROFILE: ProfileInput = ProfileSchema.parse({
  language: 'hi',
  isDemo: true,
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
  },
  careNote:
    'Low-salt diet. Avoid heavy exertion until my follow-up visit. Take medicines after food.',
  medicines: [
    {
      clientId: 'demo-med-aspirin',
      displayName: 'Aspirin',
      doseLabel: '75 mg',
      slots: ['morning'],
    },
    {
      clientId: 'demo-med-atorvastatin',
      displayName: 'Atorvastatin',
      doseLabel: '40 mg',
      slots: ['night'],
    },
  ],
  contacts: [],
});

async function main() {
  await db.user.upsert({ where: { id: DEMO_USER_ID }, create: { id: DEMO_USER_ID }, update: {} });
  await saveProfile(DEMO_USER_ID, DEMO_PROFILE);

  // Rotate: revoke earlier seed tokens, issue a new one.
  await db.deviceToken.updateMany({
    where: { userId: DEMO_USER_ID, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  const token = generateDeviceToken();
  await db.deviceToken.create({ data: { userId: DEMO_USER_ID, tokenHash: hashToken(token) } });

  console.log(`Seeded demo patient "Meera" (user ${DEMO_USER_ID}).`);
  console.log(`Demo device token (local use only):\n  ${token}`);
}

try {
  await main();
} finally {
  await db.$disconnect();
}
