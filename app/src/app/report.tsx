import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { LoadError } from '@/components/ui/load-error';
import { Screen } from '@/components/ui/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { NightCurve } from '@/features/heart-report/components/night-curve';
import { NightsChart } from '@/features/heart-report/components/nights-chart';
import { RangeSwitch } from '@/features/heart-report/components/range-switch';
import { StatChip } from '@/features/heart-report/components/stat-chip';
import {
  average,
  formatDuration,
  formatNightDate,
  formatTime,
} from '@/features/heart-report/format';
import {
  fetchNight,
  fetchNights,
  fetchSummary,
  RANGE_NIGHTS,
  type NightSummary,
  type ReportRange,
} from '@/features/heart-report/heart-report-api';
import { ListenPill } from '@/features/voice/components/listen-pill';
import { useReadAloud } from '@/features/voice/use-read-aloud';
import { useProfileReady } from '@/features/profile/use-profile-ready';
import { useApiQuery } from '@/hooks/use-api-query';
import { useLanguage } from '@/hooks/use-language';

const isRange = (value: unknown): value is ReportRange =>
  value === 'night' || value === 'week' || value === 'fortnight';

/** The AI-written summary, in the patient's language, which can also be read aloud. */
function SummaryCard({ range, nightId }: { range: ReportRange; nightId: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const summary = useApiQuery(`summary:${range}:${nightId}:${language}`, () =>
    fetchSummary(range, language, range === 'night' ? nightId : undefined),
  );
  const readAloud = useReadAloud();
  const ready = summary.data && !summary.loading ? summary.data : null;

  return (
    <Card tone="primarySoft" style={styles.summaryCard}>
      <View style={styles.row}>
        <IconBadge icon="sparkle" accent="primary" onTinted />
        <AppText variant="heading" accessibilityRole="header" style={styles.flex}>
          {t('heartReport.aiSummary')}
        </AppText>
        <ListenPill
          state={readAloud.state}
          disabled={!ready}
          onPress={() => ready && readAloud.toggle(ready.summary, language)}
        />
      </View>
      {summary.data && !summary.loading ? (
        <Animated.View entering={FadeIn.duration(300)} style={styles.summaryBody}>
          <AppText>{summary.data.summary}</AppText>
          <View style={styles.highlights}>
            {summary.data.highlights.map((highlight) => (
              <View key={highlight} style={styles.highlight}>
                <AppText variant="label">{highlight}</AppText>
              </View>
            ))}
          </View>
        </Animated.View>
      ) : summary.error ? (
        <LoadError
          message={t('heartReport.summaryError')}
          retryLabel={t('ecg.retry')}
          onRetry={summary.reload}
        />
      ) : (
        <View style={styles.row}>
          <ActivityIndicator color={Colors.primaryStrong} />
          <AppText color="textMuted">{t('heartReport.writing')}</AppText>
        </View>
      )}
      {readAloud.failed ? (
        <AppText variant="caption" color="errorText" accessibilityLiveRegion="polite">
          {t('assistant.playbackFailed')}
        </AppText>
      ) : null}
      <AppText variant="caption" color="textMuted">
        {t('heartReport.aiNote')}
      </AppText>
    </Card>
  );
}

function NightDetailView({ night }: { night: NightSummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const detail = useApiQuery(`night:${night.id}`, () => fetchNight(night.id));

  return (
    <View style={styles.section}>
      <Card style={styles.gap}>
        <View>
          <AppText variant="heading">{formatNightDate(night.nightOf, language, 'long')}</AppText>
          <AppText color="textMuted">
            {formatTime(night.startedAt, language)} – {formatTime(night.endedAt, language)} ·{' '}
            {formatDuration(night.durationMinutes, language)}
          </AppText>
        </View>
        <NightCurve series={night.series} height={160} replayKey={night.id} />
        <View style={styles.chips}>
          <StatChip label={t('heartReport.average')} value={`${night.avgHr} bpm`} tone="primary" />
          <StatChip label={t('heartReport.low')} value={`${night.minHr}`} tone="sky" />
          <StatChip label={t('heartReport.high')} value={`${night.maxHr}`} tone="primary" />
          <StatChip label={t('heartReport.hrv')} value={`${night.hrvMs} ms`} tone="lime" />
          <StatChip label={t('heartReport.signal')} value={`${night.signalPct}%`} tone="neutral" />
        </View>
      </Card>

      <Card style={styles.gap}>
        <AppText variant="heading" accessibilityRole="header">
          {t('heartReport.flaggedTitle')}
        </AppText>
        {detail.data?.events.length === 0 ? (
          <AppText color="textMuted">{t('heartReport.noFlags')}</AppText>
        ) : null}
        {detail.data?.events.map((event) => (
          <View key={event.id} style={styles.eventRow}>
            <View style={styles.eventTime}>
              <AppText variant="bodyStrong">{formatTime(event.at, language)}</AppText>
            </View>
            <View style={styles.flex}>
              <AppText>{t(`heartReport.events.${event.label}`)}</AppText>
              <AppText variant="caption" color="textMuted">
                {event.beatCount
                  ? t('heartReport.beats', { count: event.beatCount })
                  : t('heartReport.minutes', {
                      count: Math.max(1, Math.round(event.durationSeconds / 60)),
                    })}
              </AppText>
              {event.reviewState === 'reviewed' ? (
                <View style={styles.reviewed}>
                  <Icon name="checkmark" size={14} color={Colors.limeStrong} />
                  <AppText variant="label" style={styles.flex}>
                    {event.reviewNote
                      ? t('heartReport.doctorReviewedNote', { note: event.reviewNote })
                      : t('heartReport.doctorReviewed')}
                  </AppText>
                </View>
              ) : null}
            </View>
          </View>
        ))}
        {detail.data && detail.data.events.length > 0 ? (
          <AppText variant="caption" color="textMuted">
            {t('heartReport.flagNote')}
          </AppText>
        ) : null}
      </Card>

      {detail.data ? (
        <Card style={styles.deviceRow}>
          <IconBadge icon="patch" accent="primary" />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{detail.data.device.model}</AppText>
            <AppText variant="caption" color="textMuted">
              {t('heartReport.device', {
                firmware: detail.data.device.firmware,
                start: detail.data.device.batteryStart,
                end: detail.data.device.batteryEnd,
              })}
            </AppText>
          </View>
        </Card>
      ) : null}
    </View>
  );
}

function PeriodView({
  nights,
  onSelect,
}: {
  nights: NightSummary[];
  onSelect: (night: NightSummary) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <Card style={styles.gap}>
      <AppText variant="heading">{t('heartReport.nights', { count: nights.length })}</AppText>
      <NightsChart nights={nights} height={150} onSelect={onSelect} />
      <AppText variant="caption" color="textMuted">
        {t('heartReport.chartHint')}
      </AppText>
      <View style={styles.chips}>
        <StatChip
          label={t('heartReport.average')}
          value={`${average(nights.map((n) => n.avgHr))} bpm`}
          tone="primary"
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
          label={t('heartReport.hrv')}
          value={`${average(nights.map((n) => n.hrvMs))} ms`}
          tone="lime"
        />
        <StatChip
          label={t('heartReport.avgWornShort')}
          value={formatDuration(average(nights.map((n) => n.durationMinutes)), language)}
          tone="neutral"
        />
      </View>
    </Card>
  );
}

/** Every night, newest first; tapping one opens it. */
function NightList({
  nights,
  selectedId,
  onSelect,
}: {
  nights: NightSummary[];
  selectedId: string | null;
  onSelect: (night: NightSummary) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const reducedMotion = useReducedMotion();
  return (
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">
        {t('heartReport.eachNight')}
      </AppText>
      {nights.map((night, index) => {
        const selected = night.id === selectedId;
        return (
          <Animated.View
            key={night.id}
            entering={reducedMotion ? undefined : FadeInDown.delay(index * 40).duration(300)}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(night)}
              style={({ pressed }) => [
                styles.nightRow,
                selected && styles.nightRowSelected,
                pressed && { backgroundColor: Colors.surfaceMuted },
              ]}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{formatNightDate(night.nightOf, language)}</AppText>
                <AppText variant="caption" color="textMuted">
                  {formatTime(night.startedAt, language)} ·{' '}
                  {formatDuration(night.durationMinutes, language)}
                </AppText>
              </View>
              {night.eventCount > 0 ? (
                <View style={styles.flagPill}>
                  <AppText variant="label">
                    {t('heartReport.flagCount', { count: night.eventCount })}
                  </AppText>
                </View>
              ) : null}
              <View style={styles.nightBpm}>
                <AppText variant="heading">{night.avgHr}</AppText>
                <AppText variant="label" color="textMuted">
                  bpm
                </AppText>
              </View>
              <Icon name="chevronRight" size={18} color={Colors.textMuted} />
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

/**
 * The full heart report: an AI summary in the patient's language, the chosen
 * night or period in detail, and every night underneath.
 */
export default function ReportScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ range?: string; nightId?: string }>();
  const [range, setRange] = useState<ReportRange>(isRange(params.range) ? params.range : 'night');
  const [nightId, setNightId] = useState<string | null>(params.nightId ?? null);
  const profileReady = useProfileReady();
  const nights = useApiQuery(profileReady ? 'carepatch-nights' : null, fetchNights);
  const data = nights.data ?? [];

  const selected = data.find((n) => n.id === nightId) ?? data[0];
  const covered = range === 'night' ? [] : data.slice(0, RANGE_NIGHTS[range]);

  const openNight = (night: NightSummary) => {
    setNightId(night.id);
    setRange('night');
  };

  return (
    <Screen safeBottom>
      <RangeSwitch value={range} onChange={setRange} />

      {!selected ? (
        nights.error ? (
          <LoadError
            message={t('heartReport.loadError')}
            retryLabel={t('ecg.retry')}
            onRetry={nights.reload}
          />
        ) : (
          <ActivityIndicator color={Colors.primaryStrong} />
        )
      ) : (
        <>
          <SummaryCard
            key={`${range}:${range === 'night' ? selected.id : covered[0]!.id}`}
            range={range}
            nightId={range === 'night' ? selected.id : covered[0]!.id}
          />
          {range === 'night' ? (
            <NightDetailView night={selected} />
          ) : (
            <PeriodView nights={covered} onSelect={openNight} />
          )}
          <NightList
            nights={data}
            selectedId={range === 'night' ? selected.id : null}
            onSelect={openNight}
          />
          <AppText variant="caption" color="textMuted" align="center">
            {t('heartReport.disclaimer')}
          </AppText>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: Spacing.lg },
  section: { gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  summaryCard: { gap: Spacing.md },
  summaryBody: { gap: Spacing.md },
  highlights: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  highlight: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  eventRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  eventTime: {
    minWidth: 76,
    borderLeftWidth: 3,
    borderLeftColor: Colors.peachStrong,
    paddingLeft: Spacing.sm,
  },
  reviewed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    backgroundColor: Colors.limeSoft,
  },
  deviceRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  nightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  nightRowSelected: { borderColor: Colors.primaryStrong },
  nightBpm: { alignItems: 'flex-end' },
  flagPill: {
    backgroundColor: Colors.peachSoft,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
});
