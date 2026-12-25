import type { ReminderMedicine, ReminderOutput } from '../contracts/actions.js';
import { db } from '../lib/db.js';
import { ApiError } from '../middleware/error-handler.js';

export const REMINDER_INCLUDE = {
  medicine: { select: { id: true, clientId: true, displayName: true, doseLabel: true } },
} as const;

type MedicineRow = { id: string; clientId: string; displayName: string; doseLabel: string | null };

export function toReminderMedicine(medicine: MedicineRow): ReminderMedicine {
  return {
    id: medicine.id,
    clientId: medicine.clientId,
    displayName: medicine.displayName,
    ...(medicine.doseLabel !== null && { doseLabel: medicine.doseLabel }),
  };
}

export function toReminderOutput(reminder: {
  id: string;
  localTime: string;
  timezone: string;
  enabled: boolean;
  medicine: MedicineRow;
}): ReminderOutput {
  return {
    id: reminder.id,
    medicine: toReminderMedicine(reminder.medicine),
    time: reminder.localTime,
    timezone: reminder.timezone,
    repeat: 'daily',
    enabled: reminder.enabled,
  };
}

export async function listReminders(userId: string): Promise<ReminderOutput[]> {
  const reminders = await db.reminder.findMany({
    where: { enabled: true, profile: { userId } },
    include: REMINDER_INCLUDE,
    orderBy: { localTime: 'asc' },
  });
  return reminders.map(toReminderOutput);
}

export async function deleteReminder(userId: string, reminderId: string): Promise<void> {
  const { count } = await db.reminder.deleteMany({
    where: { id: reminderId, profile: { userId } },
  });
  if (count === 0) throw new ApiError(404, 'REMINDER_NOT_FOUND', 'Reminder not found.');
}
