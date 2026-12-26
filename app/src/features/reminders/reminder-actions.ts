/**
 * Confirm / delete flows. Each step reports what actually happened:
 * "saved" never implies "you will be notified".
 */
import {
  cancelNotification,
  ensureNotificationPermission,
  scheduleDailyNotification,
} from '@/features/reminders/notifications';
import {
  confirmAction,
  deleteServerReminder,
  type PreparedAction,
  type ServerReminder,
} from '@/features/reminders/reminders-api';
import { useRemindersStore } from '@/features/reminders/reminders-store';
import i18n from '@/i18n';
import { ApiRequestError } from '@/lib/api/client';

export type NotificationOutcome = 'scheduled' | 'permission_denied' | 'unsupported' | 'failed';

export type ConfirmOutcome =
  | { status: 'saved'; notification: NotificationOutcome; reminder: ServerReminder }
  | { status: 'expired' }
  | { status: 'error' };

function medicineLabel(reminder: ServerReminder): string {
  return [reminder.medicine.displayName, reminder.medicine.doseLabel].filter(Boolean).join(' ');
}

async function scheduleFor(reminder: ServerReminder): Promise<{
  outcome: NotificationOutcome;
  notificationId: string | null;
}> {
  const permission = await ensureNotificationPermission(i18n.t('reminders.channelName'));
  if (permission === 'unsupported') return { outcome: 'unsupported', notificationId: null };
  if (permission === 'denied') return { outcome: 'permission_denied', notificationId: null };
  try {
    const notificationId = await scheduleDailyNotification({
      time: reminder.time,
      title: i18n.t('reminders.notificationTitle'),
      body: i18n.t('reminders.notificationBody', { medicine: medicineLabel(reminder) }),
    });
    return { outcome: 'scheduled', notificationId };
  } catch {
    return { outcome: 'failed', notificationId: null };
  }
}

export async function confirmReminder(action: PreparedAction): Promise<ConfirmOutcome> {
  let reminder: ServerReminder;
  try {
    ({ reminder } = await confirmAction(action));
  } catch (error) {
    if (error instanceof ApiRequestError && error.code === 'ACTION_EXPIRED') {
      return { status: 'expired' };
    }
    return { status: 'error' };
  }

  // Replace any earlier notification for the same reminder (e.g. confirmed twice).
  const store = useRemindersStore.getState();
  const previous = store.reminders.find((item) => item.id === reminder.id);
  if (previous?.notificationId) await cancelNotification(previous.notificationId);

  const { outcome, notificationId } = await scheduleFor(reminder);
  store.upsert({ ...reminder, notificationId });
  return { status: 'saved', notification: outcome, reminder };
}

/** Removes a reminder on the server, then its notification and local copy. */
export async function deleteReminder(id: string): Promise<boolean> {
  try {
    await deleteServerReminder(id);
  } catch (error) {
    // Already gone on the server is fine; anything else is a real failure.
    if (!(error instanceof ApiRequestError && error.status === 404)) return false;
  }
  const store = useRemindersStore.getState();
  const reminder = store.reminders.find((item) => item.id === id);
  if (reminder?.notificationId) await cancelNotification(reminder.notificationId);
  store.remove(id);
  return true;
}
