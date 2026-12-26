import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { NightSummary } from '@/features/heart-report/heart-report-api';

const COLUMNS = [
  { key: 'night', flex: 1.5 },
  { key: 'avg', flex: 1 },
  { key: 'range', flex: 1.4 },
  { key: 'hrv', flex: 1 },
  { key: 'signal', flex: 1.1 },
  { key: 'flags', flex: 0.9 },
] as const;

const dayLabel = (nightOf: string) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
  }).format(new Date(`${nightOf}T00:00:00Z`));

/** Night-by-night figures, newest first; a row opens that night's full report. */
export function NightTable({ nights }: { nights: NightSummary[] }) {
  const { t } = useTranslation();

  return (
    <View style={styles.table}>
      <View style={[styles.row, styles.head]}>
        {COLUMNS.map((column) => (
          <AppText
            key={column.key}
            variant="label"
            color="textMuted"
            style={{ flex: column.flex }}
            numberOfLines={1}>
            {t(`doctor.table.${column.key}`)}
          </AppText>
        ))}
      </View>
      {nights.map((night, index) => {
        const cells = [
          dayLabel(night.nightOf),
          String(night.avgHr),
          `${night.minHr}–${night.maxHr}`,
          String(night.hrvMs),
          `${night.signalPct}%`,
          night.eventCount > 0 ? String(night.eventCount) : '–',
        ];
        return (
          <Pressable
            key={night.id}
            accessibilityRole="button"
            accessibilityLabel={t('doctor.table.openNight', { night: dayLabel(night.nightOf) })}
            onPress={() =>
              router.push({ pathname: '/report', params: { range: 'night', nightId: night.id } })
            }
            style={({ pressed }) => [
              styles.row,
              index % 2 === 1 && styles.striped,
              pressed && styles.pressed,
            ]}>
            {cells.map((cell, i) => {
              const column = COLUMNS[i]!;
              const flagged = column.key === 'flags' && night.eventCount > 0;
              const lowSignal = column.key === 'signal' && night.signalPct < 95;
              return (
                <View key={column.key} style={{ flex: column.flex }}>
                  <AppText
                    variant="label"
                    numberOfLines={1}
                    style={[flagged && styles.flagCell, lowSignal && styles.lowSignal]}>
                    {cell}
                  </AppText>
                </View>
              );
            })}
          </Pressable>
        );
      })}
      <AppText variant="label" color="textMuted" style={styles.foot}>
        {t('doctor.table.units')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 40,
  },
  head: { backgroundColor: Colors.surfaceMuted },
  striped: { backgroundColor: '#FAFAFB' },
  pressed: { backgroundColor: Colors.primarySoft },
  flagCell: {
    alignSelf: 'flex-start',
    minWidth: 22,
    textAlign: 'center',
    borderRadius: Radius.pill,
    overflow: 'hidden',
    backgroundColor: Colors.peachSoft,
    color: Colors.text,
  },
  lowSignal: {
    alignSelf: 'flex-start',
    paddingHorizontal: 4,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceMuted,
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
  },
  foot: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
});
