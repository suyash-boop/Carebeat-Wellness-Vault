import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Accents, Colors, Radius, Spacing, type Accent } from '@/constants/theme';
import { average, formatDuration } from '@/features/heart-report/format';
import type { NightSummary } from '@/features/heart-report/heart-report-api';

const WEEK = 7;

function Tile({
  icon,
  accent,
  label,
  value,
  unit,
  detail,
}: {
  icon: IconName;
  accent: Accent;
  label: string;
  value: string;
  unit?: string;
  detail: string;
}) {
  return (
    <View style={styles.tile}>
      <View style={styles.tileTop}>
        <View style={[styles.iconDisc, { backgroundColor: Accents[accent].background }]}>
          <Icon name={icon} size={16} color={Accents[accent].foreground} />
        </View>
        <AppText variant="label" color="textMuted" style={styles.flex} numberOfLines={2}>
          {label}
        </AppText>
      </View>
      <View style={styles.valueRow}>
        <AppText variant="title">{value}</AppText>
        {unit ? (
          <AppText variant="label" color="textMuted">
            {unit}
          </AppText>
        ) : null}
      </View>
      <AppText variant="label" color="textMuted">
        {detail}
      </AppText>
    </View>
  );
}

/** Signed change, e.g. "−3" or "+2"; figures only, never "better" or "worse". */
const delta = (now: number, before: number) => {
  const d = now - before;
  return d === 0 ? '±0' : d > 0 ? `+${d}` : `−${Math.abs(d)}`;
};

/** Last 7 nights against the 7 before, for the figures clinicians scan first. */
export function MetricGrid({ nights }: { nights: NightSummary[] }) {
  const { t } = useTranslation();
  const recent = nights.slice(0, WEEK);
  const prior = nights.slice(WEEK, WEEK * 2);
  const hr = average(recent.map((n) => n.avgHr));
  const hrv = average(recent.map((n) => n.hrvMs));
  const reduced = nights.filter((n) => n.signalPct < 95).length;
  const compare = (now: number, pick: (n: NightSummary) => number, unit: string) =>
    prior.length > 0
      ? t('doctor.vsPrior', { delta: delta(now, average(prior.map(pick))), unit })
      : t('doctor.lastNights', { count: recent.length });

  return (
    <View style={styles.grid}>
      <Tile
        icon="heart"
        accent="rose"
        label={t('doctor.metricHr')}
        value={String(hr)}
        unit="bpm"
        detail={compare(hr, (n) => n.avgHr, 'bpm')}
      />
      <Tile
        icon="ecg"
        accent="lime"
        label={t('doctor.metricHrv')}
        value={String(hrv)}
        unit="ms"
        detail={compare(hrv, (n) => n.hrvMs, 'ms')}
      />
      <Tile
        icon="clock"
        accent="sky"
        label={t('doctor.metricWear')}
        value={formatDuration(average(nights.map((n) => n.durationMinutes)), 'en')}
        detail={t('doctor.nightsRecorded', { count: nights.length })}
      />
      <Tile
        icon="patch"
        accent="peach"
        label={t('doctor.metricSignal')}
        value={`${average(nights.map((n) => n.signalPct))}%`}
        detail={
          reduced > 0 ? t('doctor.reducedNights', { count: reduced }) : t('doctor.allNightsGood')
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: Spacing.xs,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tileTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  iconDisc: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.xs },
});
