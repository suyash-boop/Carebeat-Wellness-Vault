import type { ProfileInput, ProfileOutput } from '../contracts/profile.js';
import { BloodGroup } from '../generated/prisma/client.js';
import { db } from '../lib/db.js';
import { decryptField, encryptField } from '../lib/field-crypto.js';

type WireBloodGroup = NonNullable<ProfileInput['basics']['bloodGroup']>;

const BLOOD_GROUP_TO_DB: Record<WireBloodGroup, BloodGroup> = {
  'A+': BloodGroup.A_POS,
  'A-': BloodGroup.A_NEG,
  'B+': BloodGroup.B_POS,
  'B-': BloodGroup.B_NEG,
  'AB+': BloodGroup.AB_POS,
  'AB-': BloodGroup.AB_NEG,
  'O+': BloodGroup.O_POS,
  'O-': BloodGroup.O_NEG,
};

const BLOOD_GROUP_FROM_DB = Object.fromEntries(
  Object.entries(BLOOD_GROUP_TO_DB).map(([wire, stored]) => [stored, wire]),
) as Record<BloodGroup, WireBloodGroup>;

// Age is collected, but only an approximate birth year is stored (data minimisation).
const currentYear = () => new Date().getUTCFullYear();

const PROFILE_INCLUDE = {
  conditions: { where: { active: true }, orderBy: { createdAt: 'asc' } },
  careNotes: { orderBy: { createdAt: 'desc' }, take: 1 },
  medicines: { where: { active: true }, orderBy: { createdAt: 'asc' } },
  emergencyContacts: { orderBy: { createdAt: 'asc' } },
} as const;

export async function getProfile(userId: string): Promise<ProfileOutput | null> {
  const profile = await db.patientProfile.findUnique({
    where: { userId },
    include: PROFILE_INCLUDE,
  });
  if (!profile) return null;

  return {
    language: profile.language,
    isDemo: profile.isDemo,
    basics: {
      preferredName: profile.preferredName,
      age: currentYear() - profile.birthYear,
      sex: profile.sex,
      heightCm: profile.heightCm,
      ...(profile.weightKg !== null && { weightKg: profile.weightKg.toNumber() }),
      ...(profile.bloodGroup !== null && { bloodGroup: BLOOD_GROUP_FROM_DB[profile.bloodGroup] }),
    },
    health: {
      conditions: profile.conditions.map((condition) => condition.code),
      ...(profile.heartAttackApproxDate !== null && {
        heartAttackApproxDate: profile.heartAttackApproxDate,
      }),
      ...(profile.otherConditions !== null && { otherConditions: profile.otherConditions }),
      ...(profile.allergies !== null && { allergies: profile.allergies }),
    },
    ...(profile.careNotes[0] && { careNote: profile.careNotes[0].note }),
    medicines: profile.medicines.map((medicine) => ({
      id: medicine.id,
      clientId: medicine.clientId,
      displayName: medicine.displayName,
      ...(medicine.doseLabel !== null && { doseLabel: medicine.doseLabel }),
      slots: medicine.slots,
    })),
    contacts: profile.emergencyContacts.map((contact) => ({
      id: contact.id,
      clientId: contact.clientId,
      name: contact.name,
      relationship: contact.relationship,
      phone: decryptField(contact.phoneEncrypted),
      consentConfirmedAt: contact.consentConfirmedAt.toISOString(),
    })),
    updatedAt: profile.updatedAt.toISOString(),
  };
}

/**
 * Replaces the user's profile with the given snapshot, atomically.
 * Medicines and contacts are matched on the app's `clientId`, so their server
 * ids stay stable across syncs (reminders will reference medicine ids).
 */
export async function saveProfile(userId: string, input: ProfileInput): Promise<ProfileOutput> {
  const { basics, health } = input;

  const profileFields = {
    preferredName: basics.preferredName,
    language: input.language,
    birthYear: currentYear() - basics.age,
    sex: basics.sex,
    heightCm: basics.heightCm,
    weightKg: basics.weightKg ?? null,
    bloodGroup: basics.bloodGroup ? BLOOD_GROUP_TO_DB[basics.bloodGroup] : null,
    heartAttackApproxDate: health.conditions.includes('heart_attack')
      ? (health.heartAttackApproxDate ?? null)
      : null,
    otherConditions: health.otherConditions ?? null,
    allergies: health.allergies ?? null,
    isDemo: input.isDemo,
  };

  await db.$transaction(async (tx) => {
    const { id: profileId } = await tx.patientProfile.upsert({
      where: { userId },
      create: { userId, ...profileFields },
      update: profileFields,
      select: { id: true },
    });

    // Conditions: keep the selected set, drop the rest.
    await tx.condition.deleteMany({
      where: { profileId, code: { notIn: health.conditions } },
    });
    await tx.condition.createMany({
      data: health.conditions.map((code) => ({ profileId, code })),
      skipDuplicates: true,
    });

    // Care note: the app keeps a single current note.
    await tx.careNote.deleteMany({ where: { profileId } });
    if (input.careNote) {
      await tx.careNote.create({ data: { profileId, note: input.careNote } });
    }

    // Medicines: upsert by clientId, remove any no longer in the list.
    await tx.medicine.deleteMany({
      where: { profileId, clientId: { notIn: input.medicines.map((m) => m.clientId) } },
    });
    for (const medicine of input.medicines) {
      const fields = {
        displayName: medicine.displayName,
        doseLabel: medicine.doseLabel ?? null,
        slots: medicine.slots,
        active: true,
      };
      await tx.medicine.upsert({
        where: { profileId_clientId: { profileId, clientId: medicine.clientId } },
        create: { profileId, clientId: medicine.clientId, ...fields },
        update: fields,
      });
    }

    // Emergency contacts: same pattern; phone numbers are encrypted at rest.
    await tx.emergencyContact.deleteMany({
      where: { profileId, clientId: { notIn: input.contacts.map((c) => c.clientId) } },
    });
    for (const contact of input.contacts) {
      const fields = {
        name: contact.name,
        relationship: contact.relationship,
        phoneEncrypted: encryptField(contact.phone),
        consentConfirmedAt: new Date(contact.consentConfirmedAt),
      };
      await tx.emergencyContact.upsert({
        where: { profileId_clientId: { profileId, clientId: contact.clientId } },
        create: { profileId, clientId: contact.clientId, ...fields },
        update: fields,
      });
    }
  });

  const saved = await getProfile(userId);
  if (!saved) throw new Error('Profile missing immediately after save');
  return saved;
}
