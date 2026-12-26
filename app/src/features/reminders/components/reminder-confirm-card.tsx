import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { formatClockTime } from '@/features/profile/format';
import { confirmReminder, type ConfirmOutcome } from '@/features/reminders/reminder-actions';
import { cancelAction, type PreparedAction } from '@/features/reminders/reminders-api';
import { useLanguage } from '@/hooks/use-language';

type Phase =
  | { name: 'ready'; failed?: boolean }
  | { name: 'confirming' }
  | { name: 'cancelled' }
  | { name: 'done'; outcome: Exclude<ConfirmOutcome, { status: 'error' }> };

/**
 * Exact-action confirmation: shows precisely what
 * will be saved, and nothing is saved until the patient presses Confirm.
 */
export function ReminderConfirmCard({ action }: { action: PreparedAction }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [phase, setPhase] = useState<Phase>({ name: 'ready' });
  const { medicine, time } = action.details;
  const timeLabel = formatClockTime(time, language);

  const confirm = async () => {
    setPhase({ name: 'confirming' });
    const outcome = await confirmReminder(action);
    setPhase(
      outcome.status === 'error' ? { name: 'ready', failed: true } : { name: 'done', outcome },
    );
  };

  const cancel = () => {
    setPhase({ name: 'cancelled' });
    // Best effort: an unconfirmed action also simply expires on the server.
    cancelAction(action.actionId).catch(() => undefined);
  };

  const rows = [
    {
      label: t('ask.action.medicine'),
      value: [medicine.displayName, medicine.doseLabel].filter(Boolean).join(' '),
    },
    { label: t('ask.action.time'), value: timeLabel },
    { label: t('ask.action.repeat'), value: t('ask.action.everyDay') },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Icon name="clock" size={22} color={Colors.primaryStrong} />
        <AppText variant="heading" accessibilityRole="header">
          {t('ask.action.title')}
        </AppText>
      </View>

      {rows.map((row) => (
        <View key={row.label} style={styles.row}>
          <AppText color="textMuted" style={styles.label}>
            {row.label}
          </AppText>
          <AppText variant="bodyStrong" style={styles.value}>
            {row.value}
          </AppText>
        </View>
      ))}

      {phase.name === 'ready' || phase.name === 'confirming' ? (
        <View style={styles.actions}>
          {phase.name === 'ready' && phase.failed ? (
            <AppText color="errorText" role="alert">
              {t('ask.action.error')}
            </AppText>
          ) : null}
          <Button
            label={t('ask.action.confirm')}
            icon="check"
            loading={phase.name === 'confirming'}
            onPress={confirm}
          />
          <Button
            variant="secondary"
            label={t('ask.action.cancel')}
            disabled={phase.name === 'confirming'}
            onPress={cancel}
          />
        </View>
      ) : (
        <Outcome phase={phase} timeLabel={timeLabel} />
      )}
    </View>
  );
}

function Outcome({
  phase,
  timeLabel,
}: {
  phase: Extract<Phase, { name: 'cancelled' | 'done' }>;
  timeLabel: string;
}) {
  const { t } = useTranslation();

  let lines: string[];
  let ok = false;
  if (phase.name === 'cancelled') {
    lines = [t('ask.action.cancelled')];
  } else if (phase.outcome.status === 'expired') {
    lines = [t('ask.action.expired')];
  } else {
    ok = phase.outcome.notification === 'scheduled';
    const notificationLine = {
      scheduled: t('ask.action.scheduled', { time: timeLabel }),
      permission_denied: t('ask.action.permissionDenied'),
      unsupported: t('ask.action.unsupported'),
      failed: t('ask.action.notificationFailed'),
    }[phase.outcome.notification];
    lines = [t('ask.action.saved'), notificationLine];
  }

  return (
    <View
      style={[styles.outcome, { backgroundColor: ok ? Colors.limeSoft : Colors.surfaceMuted }]}
      role="status"
      accessibilityLiveRegion="polite">
      {lines.map((line) => (
        <AppText key={line}>{line}</AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'stretch',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  label: {
    flexShrink: 0,
  },
  value: {
    flex: 1,
    textAlign: 'right',
  },
  actions: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  outcome: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
});
