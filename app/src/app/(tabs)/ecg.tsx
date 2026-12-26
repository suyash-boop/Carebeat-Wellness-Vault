import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';
import { LoadError } from '@/components/ui/load-error';
import { Screen } from '@/components/ui/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useCheckInStore } from '@/features/check-in/check-in-store';
import { BODY_FEELINGS, type Feeling } from '@/features/check-in/feelings';
import { ClinicianSummaryCard } from '@/features/doctor/components/clinician-summary-card';
import { MetricGrid } from '@/features/doctor/components/metric-grid';
import { NightTable } from '@/features/doctor/components/night-table';
import { PatientHeader } from '@/features/doctor/components/patient-header';
import { CarePlanCard, MethodCard, SymptomLog } from '@/features/doctor/components/record-cards';
import { SegmentCard } from '@/features/doctor/components/segment-card';
import { fetchClinicianReview } from '@/features/doctor/doctor-api';
import { useReviewStore } from '@/features/doctor/review-store';
import { NightsChart } from '@/features/heart-report/components/nights-chart';
import { useProfileReady } from '@/features/profile/use-profile-ready';
import { useApiQuery } from '@/hooks/use-api-query';
import { selectionFeedback } from '@/lib/haptics';

type Filter = 'all' | 'awaiting' | 'reviewed';
const FILTERS: Filter[] = ['awaiting', 'reviewed', 'all'];
const BODY: readonly Feeling[] = BODY_FEELINGS;

const nextDay = (day: string) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

function Reveal({ order, children }: { order: number; children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  return (
    <Animated.View
      entering={
        reducedMotion
          ? undefined
          : FadeInDown.delay(80 + order * 110)
              .springify()
              .damping(18)
      }>
      {children}
    </Animated.View>
  );
}

function SectionHeader({ title, caption }: { title: string; caption?: string }) {
  return (
    <View>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {caption ? (
        <AppText variant="caption" color="textMuted">
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}

/**
 * Clinician view: what the patient's cardiologist reviews — who they are, two
 * weeks of CarePatch nights condensed, every flagged segment with its ECG
 * strip and review status, trends, reported symptoms and the care plan.
 */
export default function DoctorScreen() {
  const { t } = useTranslation();
  const profileReady = useProfileReady();
  const review = useApiQuery(profileReady ? 'clinician-review' : null, fetchClinicianReview);
  const saved = useReviewStore((state) => state.saved);
  const byDay = useCheckInStore((state) => state.byDay);
  const [filter, setFilter] = useState<Filter>('awaiting');

  const nights = review.data?.nights ?? [];
  const segments = review.data?.events ?? [];
  const stateOf = (id: string, fallback: string) => saved[id]?.state ?? fallback;
  const awaiting = segments.filter((s) => stateOf(s.id, s.review.state) !== 'reviewed');
  const shown =
    filter === 'all'
      ? segments
      : filter === 'awaiting'
        ? awaiting
        : segments.filter((s) => stateOf(s.id, s.review.state) === 'reviewed');
  const startedAt = new Map(nights.map((n) => [n.id, n.startedAt]));
  const counts: Record<Filter, number> = {
    all: segments.length,
    awaiting: awaiting.length,
    reviewed: segments.length - awaiting.length,
  };

  // Body symptoms logged the day the night began or the morning after.
  const symptomsFor = (nightOf: string) =>
    [...new Set([...(byDay[nightOf] ?? []), ...(byDay[nextDay(nightOf)] ?? [])])].filter((f) =>
      BODY.includes(f),
    );

  return (
    <Screen>
      <Reveal order={0}>
        <PatientHeader
          nights={nights.length}
          lastNightOf={nights[0]?.nightOf}
          awaiting={awaiting.length}
        />
      </Reveal>

      {!review.data ? (
        review.error ? (
          <LoadError
            message={t('doctor.loadError')}
            retryLabel={t('ecg.retry')}
            onRetry={review.reload}
          />
        ) : (
          <ActivityIndicator color={Colors.primaryStrong} />
        )
      ) : nights.length === 0 ? (
        <AppText color="textMuted">{t('doctor.noNights')}</AppText>
      ) : (
        <>
          <Reveal order={1}>
            <ClinicianSummaryCard latestNightId={nights[0]!.id} />
          </Reveal>

          <Reveal order={2}>
            <MetricGrid nights={nights} />
          </Reveal>

          <Reveal order={4}>
            <View style={styles.section}>
              <SectionHeader
                title={t('doctor.segmentsTitle')}
                caption={t('doctor.segmentsCaption')}
              />
              <View role="tablist" style={styles.filters}>
                {FILTERS.map((value) => {
                  const selected = value === filter;
                  return (
                    <Pressable
                      key={value}
                      role="tab"
                      aria-selected={selected}
                      onPress={() => {
                        selectionFeedback();
                        setFilter(value);
                      }}
                      style={[styles.filter, selected && styles.filterOn]}>
                      <AppText variant="label">{t(`doctor.filters.${value}`)}</AppText>
                      <View style={[styles.count, selected && styles.countOn]}>
                        <AppText variant="label">{counts[value]}</AppText>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              {shown.length === 0 ? (
                <Card tone="limeSoft">
                  <AppText>
                    {filter === 'awaiting' ? t('doctor.allReviewed') : t('doctor.noneInFilter')}
                  </AppText>
                </Card>
              ) : (
                shown.map((segment) => (
                  <SegmentCard
                    key={segment.id}
                    segment={segment}
                    nightStartedAt={startedAt.get(segment.nightId) ?? segment.at}
                    symptoms={symptomsFor(segment.nightOf)}
                  />
                ))
              )}
            </View>
          </Reveal>

          <View style={styles.section}>
            <SectionHeader title={t('doctor.trendTitle')} caption={t('doctor.trendCaption')} />
            <Card style={styles.gap}>
              <NightsChart
                nights={nights}
                height={140}
                onSelect={(night) =>
                  router.push({
                    pathname: '/report',
                    params: { range: 'night', nightId: night.id },
                  })
                }
              />
              <View style={styles.legend}>
                <View style={styles.legendDot} />
                <AppText variant="label" color="textMuted">
                  {t('doctor.trendLegend')}
                </AppText>
              </View>
            </Card>
          </View>

          <View style={styles.section}>
            <SectionHeader title={t('doctor.tableTitle')} caption={t('doctor.tableCaption')} />
            <NightTable nights={nights} />
          </View>

          <SymptomLog />
          <CarePlanCard />
          <MethodCard />

          <AppText variant="caption" color="textMuted" align="center">
            {t('doctor.disclaimer')}
          </AppText>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.md },
  section: { gap: Spacing.md },
  filters: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 40,
    paddingLeft: Spacing.md,
    paddingRight: Spacing.xs,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  filterOn: { backgroundColor: Colors.primary, borderColor: Colors.primaryStrong },
  count: {
    minWidth: 26,
    alignItems: 'center',
    borderRadius: Radius.pill,
    paddingHorizontal: 6,
    backgroundColor: Colors.surfaceMuted,
  },
  countOn: { backgroundColor: Colors.surface },
  legend: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.peachStrong,
  },
});
