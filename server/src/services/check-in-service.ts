import { FEELINGS, type Feeling } from '../contracts/check-in.js';
import { db } from '../lib/db.js';
import { ApiError } from '../middleware/error-handler.js';

/** A day further than this from the server's clock is a mistake, not a time zone. */
const MAX_DAY_SKEW_MS = 2 * 86_400_000;
export const MAX_CHECK_IN_DAYS = 30;

export type CheckIn = { day: string; feelings: Feeling[]; updatedAt: string };

async function profileId(userId: string): Promise<string> {
  const profile = await db.patientProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile)
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Finish setting up your profile first.');
  return profile.id;
}

const toDay = (date: Date) => date.toISOString().slice(0, 10);
/** Keeps a stable order whatever order the app sent them in. */
const ordered = (feelings: string[]) => FEELINGS.filter((f) => feelings.includes(f));

/** Saves (or replaces) the check-in for one local day. */
export async function saveCheckIn(
  userId: string,
  input: { day: string; feelings: Feeling[] },
): Promise<CheckIn> {
  const day = new Date(`${input.day}T00:00:00Z`);
  if (Math.abs(day.getTime() - Date.now()) > MAX_DAY_SKEW_MS) {
    throw new ApiError(400, 'INVALID_DAY', 'Check-ins can only be saved for today.');
  }
  const id = await profileId(userId);
  const feelings = ordered([...new Set(input.feelings)]);
  const row = await db.dailyCheckIn.upsert({
    where: { profileId_day: { profileId: id, day } },
    create: { profileId: id, day, feelings },
    update: { feelings },
    select: { day: true, feelings: true, updatedAt: true },
  });
  return {
    day: toDay(row.day),
    feelings: ordered(row.feelings),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** The latest check-ins, newest first. */
export async function listCheckIns(userId: string, days: number): Promise<CheckIn[]> {
  const id = await profileId(userId);
  const rows = await db.dailyCheckIn.findMany({
    where: { profileId: id },
    orderBy: { day: 'desc' },
    take: Math.min(days, MAX_CHECK_IN_DAYS),
    select: { day: true, feelings: true, updatedAt: true },
  });
  return rows.map((row) => ({
    day: toDay(row.day),
    feelings: ordered(row.feelings),
    updatedAt: row.updatedAt.toISOString(),
  }));
}
