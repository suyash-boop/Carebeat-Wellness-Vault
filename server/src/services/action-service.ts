import {
  MedicineReminderArgsSchema,
  type ConfirmedAction,
  type MedicineReminderArgs,
  type PreparedAction,
} from '../contracts/actions.js';
import { db } from '../lib/db.js';
import { generateConfirmationToken, hashesEqual, hashToken } from '../lib/tokens.js';
import { ApiError } from '../middleware/error-handler.js';
import { REMINDER_INCLUDE, toReminderMedicine, toReminderOutput } from './reminder-service.js';

/** How long the patient has to confirm a prepared action. */
const ACTION_TTL_MS = 10 * 60 * 1000;

type Language = 'en' | 'hi';

const LOCALES: Record<Language, string> = { en: 'en-IN', hi: 'hi-IN' };

function formatTime(time: string, language: Language): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return new Intl.DateTimeFormat(LOCALES[language], {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2000, 0, 1, hours, minutes)));
}

function reminderSummary(medicine: string, time: string, language: Language): string {
  const when = formatTime(time, language);
  return language === 'hi'
    ? `हर दिन ${when} पर ${medicine} लेने की याद दिलाएँ`
    : `Remind you every day at ${when} to take ${medicine}`;
}

const medicineNotFound = () =>
  new ApiError(404, 'MEDICINE_NOT_FOUND', 'That medicine is not in your saved list.');

/**
 * Prepares (but does not perform) a daily medicine reminder. The medicine must
 * already be in the patient's own list — the model can never invent one.
 */
export async function prepareMedicineReminder(
  userId: string,
  args: MedicineReminderArgs,
  language: Language,
): Promise<PreparedAction> {
  const medicine = await db.medicine.findFirst({
    where: { id: args.medicineId, active: true, profile: { userId } },
    select: { id: true, clientId: true, displayName: true, doseLabel: true },
  });
  if (!medicine) throw medicineNotFound();

  const confirmationToken = generateConfirmationToken();
  const action = await db.pendingAction.create({
    data: {
      userId,
      type: 'medicine_reminder',
      arguments: args,
      confirmationTokenHash: hashToken(confirmationToken),
      expiresAt: new Date(Date.now() + ACTION_TTL_MS),
    },
    select: { id: true, expiresAt: true },
  });

  const label = [medicine.displayName, medicine.doseLabel].filter(Boolean).join(' ');
  return {
    actionId: action.id,
    type: 'medicine_reminder',
    summary: reminderSummary(label, args.time, language),
    confirmationToken,
    expiresAt: action.expiresAt.toISOString(),
    details: {
      medicine: toReminderMedicine(medicine),
      time: args.time,
      timezone: args.timezone,
      repeat: 'daily',
    },
  };
}

/**
 * Performs a prepared action. One-use and idempotent: confirming the same
 * action again (a double tap, a retried request) returns the original result
 * instead of creating anything new.
 */
export async function confirmAction(
  userId: string,
  actionId: string,
  confirmationToken: string,
): Promise<ConfirmedAction> {
  const action = await db.pendingAction.findFirst({ where: { id: actionId, userId } });
  if (!action) throw new ApiError(404, 'ACTION_NOT_FOUND', 'This action no longer exists.');
  if (!hashesEqual(action.confirmationTokenHash, hashToken(confirmationToken))) {
    throw new ApiError(403, 'INVALID_CONFIRMATION', 'This confirmation is not valid.');
  }
  if (action.status === 'cancelled') {
    throw new ApiError(409, 'ACTION_CANCELLED', 'This action was cancelled.');
  }
  if (action.status === 'confirmed') {
    const reminder = action.resultId
      ? await db.reminder.findFirst({
          where: { id: action.resultId, profile: { userId } },
          include: REMINDER_INCLUDE,
        })
      : null;
    if (reminder) {
      return { status: 'saved', alreadyConfirmed: true, reminder: toReminderOutput(reminder) };
    }
    // Confirmed earlier, but its reminder has since been deleted: don't silently recreate it.
    throw new ApiError(409, 'ACTION_ALREADY_USED', 'This action was already used.');
  }
  if (action.expiresAt.getTime() < Date.now()) {
    throw new ApiError(410, 'ACTION_EXPIRED', 'This confirmation has expired. Please ask again.');
  }

  const args = MedicineReminderArgsSchema.parse(action.arguments);

  return db.$transaction(async (tx) => {
    // Claim the action atomically so two concurrent confirmations cannot both proceed.
    const claimed = await tx.pendingAction.updateMany({
      where: { id: action.id, status: 'pending' },
      data: { status: 'confirmed', confirmedAt: new Date() },
    });
    if (claimed.count === 0) {
      throw new ApiError(
        409,
        'ACTION_IN_PROGRESS',
        'This action is already being confirmed.',
        true,
      );
    }

    // Re-check: the medicine may have been removed since the action was prepared.
    const medicine = await tx.medicine.findFirst({
      where: { id: args.medicineId, active: true, profile: { userId } },
      select: { id: true, profileId: true },
    });
    if (!medicine) throw medicineNotFound();

    const reminder = await tx.reminder.upsert({
      where: { medicineId_localTime: { medicineId: medicine.id, localTime: args.time } },
      create: {
        profileId: medicine.profileId,
        medicineId: medicine.id,
        localTime: args.time,
        timezone: args.timezone,
      },
      update: { enabled: true, timezone: args.timezone },
      include: REMINDER_INCLUDE,
    });

    await tx.pendingAction.update({ where: { id: action.id }, data: { resultId: reminder.id } });
    return { status: 'saved', alreadyConfirmed: false, reminder: toReminderOutput(reminder) };
  });
}

/** Cancels a pending action. Idempotent; confirmed actions are left untouched. */
export async function cancelAction(userId: string, actionId: string): Promise<void> {
  await db.pendingAction.updateMany({
    where: { id: actionId, userId, status: 'pending' },
    data: { status: 'cancelled' },
  });
}
