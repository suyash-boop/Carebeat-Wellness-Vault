import { FEELING_WORDS, type Feeling } from '../contracts/check-in.js';
import { db } from '../lib/db.js';

/**
 * `buildAssistantContext`: only the minimal profile context the assistant needs. Selected field-by-field so that identity data
 * (name, contacts, phone numbers, location) can never reach the model.
 */

export type SourceKind =
  'care_note' | 'medicine' | 'condition' | 'allergies' | 'hospital' | 'carepatch' | 'check_ins';

/** A piece of patient-entered context the model may cite. */
export type ContextSource = {
  id: string;
  kind: SourceKind;
  /** Medicine name, condition code or hospital name; unused for care notes and allergies. */
  ref: string;
};

export type AssistantContext = {
  /** Rendered context block for the prompt. */
  text: string;
  sources: Map<string, ContextSource>;
};

const SLOT_TIMES = { morning: '08:00', afternoon: '14:00', evening: '18:00', night: '21:00' };

/** Age bands rather than exact age: enough context, less identifying. */
function ageBand(birthYear: number): string {
  const age = new Date().getUTCFullYear() - birthYear;
  const decade = Math.floor(age / 10) * 10;
  return `${decade}s`;
}

const RECENT_CHECK_INS = 7;
const CHECK_INS_SOURCE: ContextSource = { id: 'check-ins', kind: 'check_ins', ref: '' };

/** What the patient said about how they felt during the day, newest first. */
function checkInLines(
  checkIns: { day: Date; feelings: string[] }[],
  sources: Map<string, ContextSource>,
): string[] {
  if (checkIns.length === 0)
    return ['Daily check-ins ("How do you feel today?"): none logged yet.'];
  sources.set(CHECK_INS_SOURCE.id, CHECK_INS_SOURCE);
  return [
    '[check-ins] How the patient said they felt during the day (their own words), newest first:',
    ...checkIns.map(({ day, feelings }) => {
      const words = feelings.map((f) => FEELING_WORDS[f as Feeling] ?? f).join(', ');
      return `- ${calendarDate(day.toISOString().slice(0, 10))}: ${words}`;
    }),
  ];
}

/** "2026-10-10" → "Sat, 10 Oct" (a calendar date, so no time zone shift). */
const calendarDate = (date: string) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${date}T00:00:00Z`));

const CAREPATCH_SOURCE: ContextSource = { id: 'carepatch', kind: 'carepatch', ref: '' };

/** What the assistant may say about CarePatch, which is still a prototype. */
const CAREPATCH_FACTS = [
  "[carepatch] About CarePatch, CareBeat's own hardware (facts from the CareBeat team):",
  '- CarePatch is a lightweight stick-on ECG patch worn on the chest overnight and removed in the morning.',
  "- It records only the heart's electrical signal. It does not measure blood pressure, blood oxygen or temperature.",
  '- It is an early prototype, not a validated medical device. It cannot predict, detect or prevent a heart attack.',
].join('\n');

/**
 * Hospitals the patient looked up in the app, as the app sends them: names and
 * distances only. The patient's own location never reaches the model.
 */
export type HospitalContext = {
  name: string;
  distanceKm: number;
  emergency: boolean | null;
  cardiology: boolean;
};

function hospitalLines(hospitals: HospitalContext[], sources: Map<string, ContextSource>) {
  if (hospitals.length === 0) return ['Nearby hospitals: not looked up in the app yet.'];
  return [
    'Nearby hospitals the patient looked up in the app (OpenStreetMap data, may be incomplete; straight-line distance):',
    ...hospitals.map((hospital, index) => {
      const id = `hospital:${index + 1}`;
      sources.set(id, { id, kind: 'hospital', ref: hospital.name });
      // Spell out "not listed" so the model cannot read silence as a yes.
      const emergency = hospital.emergency === true ? 'listed' : 'not listed';
      const cardiology = hospital.cardiology ? 'listed' : 'not listed';
      return `- [${id}] ${hospital.name}, ${hospital.distanceKm} km; emergency department: ${emergency}; cardiology: ${cardiology}`;
    }),
  ];
}

export async function buildAssistantContext(
  userId: string,
  hospitals: HospitalContext[] = [],
): Promise<AssistantContext | null> {
  const profile = await db.patientProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      birthYear: true,
      heartAttackApproxDate: true,
      otherConditions: true,
      allergies: true,
      conditions: { where: { active: true }, select: { code: true } },
      careNotes: { orderBy: { createdAt: 'desc' }, take: 1, select: { note: true } },
      checkIns: {
        orderBy: { day: 'desc' },
        take: RECENT_CHECK_INS,
        select: { day: true, feelings: true },
      },
      medicines: {
        where: { active: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true, displayName: true, doseLabel: true, slots: true },
      },
    },
  });
  if (!profile) return null;

  const sources = new Map<string, ContextSource>();
  const lines: string[] = [`Age group: ${ageBand(profile.birthYear)}`];

  if (profile.conditions.length > 0) {
    const items = profile.conditions.map(({ code }) => {
      const id = `condition:${code}`;
      sources.set(id, { id, kind: 'condition', ref: code });
      const when =
        code === 'heart_attack' && profile.heartAttackApproxDate
          ? ` (approx. ${profile.heartAttackApproxDate})`
          : '';
      return `- [${id}] ${code}${when}`;
    });
    lines.push('Self-reported conditions:', ...items);
  }
  if (profile.otherConditions) {
    lines.push(`Other self-reported conditions: ${profile.otherConditions}`);
  }
  if (profile.allergies) {
    sources.set('allergies', { id: 'allergies', kind: 'allergies', ref: '' });
    lines.push(`[allergies] Self-reported allergies: ${profile.allergies}`);
  }

  if (profile.medicines.length > 0) {
    lines.push('Current medicines, as prescribed (patient-entered):');
    for (const medicine of profile.medicines) {
      const id = `medicine:${medicine.id}`;
      sources.set(id, { id, kind: 'medicine', ref: medicine.displayName });
      const dose = medicine.doseLabel ? ` ${medicine.doseLabel}` : '';
      const times = medicine.slots.map((slot) => `${slot} ${SLOT_TIMES[slot]}`).join(', ');
      lines.push(`- [${id}] ${medicine.displayName}${dose} — ${times}`);
    }
  } else {
    lines.push('Current medicines: none entered.');
  }

  const careNote = profile.careNotes[0]?.note;
  if (careNote) {
    sources.set('care-note', { id: 'care-note', kind: 'care_note', ref: '' });
    lines.push(`[care-note] Patient's own notes of their clinician's instructions: ${careNote}`);
  } else {
    lines.push('Clinician instructions: none entered.');
  }

  lines.push(...hospitalLines(hospitals, sources));

  sources.set(CAREPATCH_SOURCE.id, CAREPATCH_SOURCE);
  lines.push(...checkInLines(profile.checkIns, sources));
  lines.push(CAREPATCH_FACTS);

  return { text: lines.join('\n'), sources };
}
