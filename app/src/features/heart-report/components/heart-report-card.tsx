import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { PressableScale } from '@/components/motion/pressable-scale';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { HeartGlyph } from '@/components/ui/heart-glyph';
import { LoadError } from '@/components/ui/load-error';
import { Colors, Elevation, Radius, Spacing } from '@/constants/theme';
import { NightCurve } from '@/features/heart-report/components/night-curve';
import { NightsChart } from '@/features/heart-report/components/nights-chart';
import { RangeSwitch } from '@/features/heart-report/components/range-switch';
import { StatChip } from '@/features/heart-report/components/stat-chip';
import { average, formatDuration, formatTime } from '@/features/heart-report/format';
import {
  fetchNights,
  RANGE_NIGHTS,
  type NightSummary,
  type ReportRange,
} from '@/features/heart-report/heart-report-api';
import { useProfileReady } from '@/features/profile/use-profile-ready';
import { useApiQuery } from '@/hooks/use-api-query';
import { useCountUp } from '@/hooks/use-count-up';
import { useLanguage } from '@/hooks/use-language';

function BigNumber({ value, unit }: { value: number; unit: string }) {
  const shown = useCountUp(value, 900, 150);
  return (
    <View style={styles.bigNumber}>
      <AppText style={styles.bigValue}>{shown}</AppText>
      <AppText variant="caption" color="textMuted">
        {unit}
      </AppText>
    </View>
  );
}

function NightView({ night }: { night: NightSummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <View style={styles.body}>
      <View style={styles.headline}>
        <BigNumber value={night.avgHr} unit={t('heartReport.bpmAverage')} />
        <View style={styles.headlineSide}>
          <AppText variant="bodyStrong">
            {formatTime(night.startedAt, language)} – {formatTime(night.endedAt, language)}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {t('heartReport.worn', { duration: formatDuration(night.durationMinutes, language) })}
          </AppText>
        </View>
      </View>
      <NightCurve series={night.series} replayKey={night.id} />
      <View style={styles.chips}>
        <StatChip label={t('heartReport.low')} value={`${night.minHr}`} tone="sky" />
        <StatChip label={t('heartReport.high')} value={`${night.maxHr}`} tone="primary" />
        <StatChip label={t('heartReport.hrv')} value={`${night.hrvMs} ms`} tone="lime" />
        <StatChip
          label={t('heartReport.flagged')}
          value={`${night.eventCount}`}
          tone={night.eventCount > 0 ? 'peach' : 'neutral'}
        />
      </View>
    </View>
  );
}

function PeriodView({ nights }: { nights: NightSummary[] }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const ordered = [...nights].reverse();
  const half = Math.floor(ordered.length / 2);
  const change =
    average(ordered.slice(half).map((n) => n.avgHr)) -
    average(ordered.slice(0, half).map((n) => n.avgHr));
  const flaggedNights = nights.filter((n) => n.eventCount > 0).length;

  return (
    <View style={styles.body}>
      <View style={styles.headline}>
        <BigNumber value={average(nights.map((n) => n.avgHr))} unit={t('heartReport.bpmAverage')} />
        <View style={styles.headlineSide}>
          <AppText variant="bodyStrong">
            {t('heartReport.nights', { count: nights.length })}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {t('heartReport.avgWorn', {
              duration: formatDuration(average(nights.map((n) => n.durationMinutes)), language),
            })}
          </AppText>
        </View>
      </View>
      <NightsChart nights={nights} height={110} />
      <View style={styles.chips}>
        <StatChip
          label={t('heartReport.trend')}
          value={
            change === 0
              ? t('heartReport.steady')
              : `${change > 0 ? '+' : '−'}${Math.abs(change)} bpm`
          }
          tone={change <= 0 ? 'lime' : 'peach'}
        />
        <StatChip
          label={t('heartReport.low')}
          value={`${Math.min(...nights.map((n) => n.minHr))}`}
          tone="sky"
        />
        <StatChip
          label={t('heartReport.high')}
          value={`${Math.max(...nights.map((n) => n.maxHr))}`}
          tone="primary"
        />
        <StatChip
          label={t('heartReport.flaggedNights')}
          value={`${flaggedNights}`}
          tone={flaggedNights > 0 ? 'peach' : 'neutral'}
        />
      </View>
    </View>
  );
}

/**
 * Home's first card: the latest CarePatch night, or the trend over a week or
 * 15 nights. Tapping through opens the full report with an AI summary.
 */
export function HeartReportCard() {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const profileReady = useProfileReady();
  const nights = useApiQuery(profileReady ? 'carepatch-nights' : null, fetchNights);
  const [range, setRange] = useState<ReportRange>('night');
  const data = nights.data ?? [];
  const latest = data[0];

  const open = () => router.push({ pathname: '/report', params: { range } });

  return (
    <View style={[styles.card, Elevation]}>
      <View style={styles.header}>
        {/* Beats at last night's average rate. */}
        <View style={styles.heartBadge}>
          <HeartGlyph size={28} bpm={latest?.avgHr} />
        </View>
        <View style={styles.titles}>
          <AppText variant="heading" accessibilityRole="header">
            {t('heartReport.title')}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {t('heartReport.source')}
          </AppText>
        </View>
      </View>

      <RangeSwitch value={range} onChange={setRange} />

      {latest ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('heartReport.openReport')}
          onPress={open}
          pressedScale={0.985}>
          <Animated.View key={range} entering={reducedMotion ? undefined : FadeIn.duration(280)}>
            {range === 'night' ? (
              <NightView night={latest} />
            ) : (
              <PeriodView nights={data.slice(0, RANGE_NIGHTS[range])} />
            )}
          </Animated.View>
        </PressableScale>
      ) : nights.error ? (
        <LoadError
          message={t('heartReport.loadError')}
          retryLabel={t('ecg.retry')}
          onRetry={nights.reload}
        />
      ) : (
        <View style={styles.loading}>
          <ActivityIndicator color={Colors.primaryStrong} />
          <AppText variant="caption" color="textMuted">
            {t('heartReport.syncing')}
          </AppText>
        </View>
      )}

      {latest ? (
        <Pressable accessibilityRole="button" onPress={open} hitSlop={8} style={styles.footer}>
          <AppText variant="bodyStrong" style={styles.footerText}>
            {t('heartReport.seeFull')}
          </AppText>
          <Icon name="chevronRight" size={18} color={Colors.primaryStrong} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  titles: {
    flex: 1,
  },
  heartBadge: {
    width: 48,
    height: 48,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: Spacing.lg,
  },
  headline: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  headlineSide: {
    alignItems: 'flex-end',
    flexShrink: 1,
  },
  bigNumber: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.xs,
  },
  bigValue: {
    fontSize: 46,
    lineHeight: 52,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  loading: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    minHeight: 40,
  },
  footerText: {
    color: Colors.primaryStrong,
  },
});
