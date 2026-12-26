import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/app-text';
import { ListRow } from '@/components/ui/list-row';
import { formatClockTime } from '@/features/profile/format';
import { deleteReminder } from '@/features/reminders/reminder-actions';
import { useRemindersStore } from '@/features/reminders/reminders-store';
import { useLanguage } from '@/hooks/use-language';

/** Confirmed reminders, with an honest note when this phone will not alert. */
export function ReminderList() {
  const { t } = useTranslation();
  const language = useLanguage();
  const reminders = useRemindersStore((state) => state.reminders);
  const [deleteFailed, setDeleteFailed] = useState(false);

  if (reminders.length === 0) {
    return <AppText color="textMuted">{t('care.noReminders')}</AppText>;
  }

  const remove = async (id: string) => {
    setDeleteFailed(!(await deleteReminder(id)));
  };

  return (
    <>
      {reminders.map((reminder) => {
        const schedule = t('care.reminderEveryDay', {
          time: formatClockTime(reminder.time, language),
        });
        return (
          <ListRow
            key={reminder.id}
            icon="clock"
            accent="primary"
            title={[reminder.medicine.displayName, reminder.medicine.doseLabel]
              .filter(Boolean)
              .join(' ')}
            subtitle={
              reminder.notificationId ? schedule : `${schedule} · ${t('care.noPhoneAlert')}`
            }
            onRemove={() => remove(reminder.id)}
            removeLabel={t('care.deleteReminder')}
          />
        );
      })}
      {deleteFailed ? (
        <AppText variant="caption" color="errorText" role="alert">
          {t('care.deleteFailed')}
        </AppText>
      ) : null}
    </>
  );
}
