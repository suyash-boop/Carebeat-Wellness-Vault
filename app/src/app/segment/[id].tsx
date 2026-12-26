import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { TextField } from '@/components/form/text-field';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { LoadError } from '@/components/ui/load-error';
import { Screen } from '@/components/ui/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useCheckInStore } from '@/features/check-in/check-in-store';
import { BODY_FEELINGS, type Feeling } from '@/features/check-in/feelings';
import { EcgStrip } from '@/features/doctor/components/ecg-strip';
import { ReviewPill } from '@/features/doctor/components/review-pill';
import { FactChip } from '@/features/doctor/components/segment-card';
import {
  fetchClinicianReview,
  saveSegmentReview,
  type FlaggedSegment,
} from '@/features/doctor/doctor-api';
import { useReviewStore, useSegmentReview } from '@/features/doctor/review-store';
import {
  reviewedWhen,
  SEGMENT_META,
  segmentLength,
  segmentWhen,
} from '@/features/doctor/segment-meta';
import { formatDuration } from '@/features/heart-report/format';
import type { NightSummary } from '@/features/heart-report/heart-report-api';
import { useApiQuery } from '@/hooks/use-api-query';
import { impactFeedback, selectionFeedback } from '@/lib/haptics';

const WINDOWS = [10, 30] as const;
const BODY: readonly Feeling[] = BODY_FEELINGS;

const nextDay = (day: string) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** Earlier / later through the night, and 10 s or 30 s at a time. */
function StripViewer({ segment, night }: { segment: FlaggedSegment; night: NightSummary }) {
  const { t } = useTranslation();
  const [size, setSize] = useState<(typeof WINDOWS)[number]>(10);
  const [start, setStart] = useState(segment.strip.startSeconds);
  const nightSeconds = night.durationMinutes * 60;
  const move = (direction: -1 | 1) => {
    selectionFeedback();
    setStart((current) => Math.min(Math.max(0, current + direction * size), nightSeconds - size));
  };

  return (
    <Card style={styles.gap}>
      <View style={styles.row}>
        <AppText variant="heading" style={styles.flex}>
          {t('doctor.ecgTitle')}
        </AppText>
        <View style={styles.segmented}>
          {WINDOWS.map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: value === size }}
              onPress={() => {
                selectionFeedback();
                setSize(value);
              }}
              style={[styles.segment, value === size && styles.segmentOn]}>
              <AppText variant="label">{t('doctor.seconds', { count: value })}</AppText>
            </Pressable>
          ))}
        </View>
      </View>
      <EcgStrip
        nightId={segment.nightId}
        nightStartedAt={night.startedAt}
        startSeconds={start}
        durationSeconds={size}
        height={220}
      />
      <View style={styles.row}>
        <Button
          variant="secondary"
          label={t('doctor.earlier')}
          onPress={() => move(-1)}
          disabled={start <= 0}
        />
        <View style={styles.flex} />
        <Button
          variant="secondary"
          label={t('doctor.later')}
          onPress={() => move(1)}
          disabled={start + size >= nightSeconds}
        />
      </View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.triangle} />
          <AppText variant="label" color="textMuted">
            {t('doctor.legendEarly')}
          </AppText>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.lostSwatch} />
          <AppText variant="label" color="textMuted">
            {t('doctor.legendLost')}
          </AppText>
        </View>
        <AppText variant="label" color="textMuted">
          {t('doctor.legendGrid')}
        </AppText>
      </View>
    </Card>
  );
}

function ReviewPanel({ segment }: { segment: FlaggedSegment }) {
  const { t } = useTranslation();
  const review = useSegmentReview(segment);
  const setSaved = useReviewStore((state) => state.set);
  const [note, setNote] = useState(review.note ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const reviewed = review.state === 'reviewed';

  const save = async (state: 'reviewed' | 'not_requested') => {
    setSaving(true);
    setError(false);
    try {
      const saved = await saveSegmentReview(segment.id, { state, note: note.trim() || null });
      setSaved(segment.id, saved);
      if (state === 'not_requested') setNote('');
      impactFeedback();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card tone={reviewed ? 'limeSoft' : 'surface'} style={styles.gap}>
      <View style={styles.row}>
        <AppText variant="heading" style={styles.flex}>
          {t('doctor.reviewTitle')}
        </AppText>
        <ReviewPill state={review.state} />
      </View>
      {reviewed ? (
        <Animated.View entering={FadeInDown.springify().damping(16)} style={styles.gap}>
          <AppText color="textMuted">
            {t('doctor.reviewedAt', {
              when: review.reviewedAt ? reviewedWhen(review.reviewedAt) : '',
            })}
          </AppText>
          {review.note ? (
            <View style={styles.note}>
              <Icon name="note" size={18} color={Colors.limeStrong} />
              <AppText style={styles.flex}>{review.note}</AppText>
            </View>
          ) : null}
          <Button
            variant="secondary"
            label={t('doctor.undoReview')}
            loading={saving}
            onPress={() => void save('not_requested')}
          />
        </Animated.View>
      ) : (
        <>
          <TextField
            label={t('doctor.noteLabel')}
            optional
            placeholder={t('doctor.notePlaceholder')}
            value={note}
            onChangeText={setNote}
            maxLength={500}
            multiline
          />
          <Button
            icon="checkmark"
            label={t('doctor.markReviewed')}
            loading={saving}
            onPress={() => void save('reviewed')}
          />
        </>
      )}
      {error ? (
        <AppText color="errorText" accessibilityLiveRegion="polite">
          {t('doctor.reviewError')}
        </AppText>
      ) : null}
    </Card>
  );
}

/** One flagged segment in detail: its ECG, the facts behind the flag and the review. */
export default function SegmentScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const review = useApiQuery('clinician-review', fetchClinicianReview);
  const byDay = useCheckInStore((state) => state.byDay);

  const segment = review.data?.events.find((event) => event.id === id);
  const night = review.data?.nights.find((n) => n.id === segment?.nightId);

  if (!segment || !night) {
    return (
      <Screen safeBottom>
        {review.error || (review.data && !segment) ? (
          <LoadError
            message={t('doctor.loadError')}
            retryLabel={t('ecg.retry')}
            onRetry={review.reload}
          />
        ) : (
          <ActivityIndicator color={Colors.primaryStrong} />
        )}
      </Screen>
    );
  }

  const meta = SEGMENT_META[segment.label];
  const symptoms = [
    ...new Set([...(byDay[night.nightOf] ?? []), ...(byDay[nextDay(night.nightOf)] ?? [])]),
  ].filter((f) => BODY.includes(f));

  return (
    <Screen safeBottom>
      <View style={styles.head}>
        <IconBadge icon={meta.icon} accent={meta.accent} size={52} />
        <View style={styles.flex}>
          <AppText variant="title">{t(`doctor.labels.${segment.label}`)}</AppText>
          <AppText color="textMuted">
            {t('doctor.nightOf', { when: segmentWhen(segment.nightOf, segment.at) })}
          </AppText>
        </View>
      </View>

      <StripViewer segment={segment} night={night} />

      <Card style={styles.gap}>
        <AppText variant="heading">{t('doctor.factsTitle')}</AppText>
        <View style={styles.facts}>
          {segment.heartRate ? (
            <FactChip label={t('doctor.hr')} value={t('doctor.hrRange', segment.heartRate)} />
          ) : null}
          <FactChip label={t('doctor.length')} value={segmentLength(segment.durationSeconds)} />
          {segment.beatCount ? (
            <FactChip label={t('doctor.earlyBeats')} value={String(segment.beatCount)} />
          ) : null}
          <FactChip label={t('doctor.nightSignal')} value={`${night.signalPct}%`} />
          <FactChip label={t('doctor.source')} value={t('doctor.sourceRule')} />
        </View>
        <AppText variant="caption" color="textMuted">
          {t(`doctor.rules.${segment.label}`)}
        </AppText>
        {symptoms.length > 0 ? (
          <View style={styles.symptoms}>
            <Icon name="symptoms" size={18} color={Colors.dangerStrong} />
            <AppText style={styles.flex}>
              {t('doctor.reported', {
                symptoms: symptoms.map((s) => t(`checkIn.feelings.${s}`)).join(', '),
              })}
            </AppText>
          </View>
        ) : null}
      </Card>

      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({ pathname: '/report', params: { range: 'night', nightId: night.id } })
        }
        style={({ pressed }) => [styles.nightLink, pressed && styles.pressed]}>
        <IconBadge icon="patch" accent="primary" size={40} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{t('doctor.fullNight')}</AppText>
          <AppText variant="caption" color="textMuted">
            {t('doctor.nightLine', {
              avg: night.avgHr,
              worn: formatDuration(night.durationMinutes, 'en'),
              flags: night.eventCount,
            })}
          </AppText>
        </View>
        <Icon name="chevronRight" size={20} color={Colors.textMuted} />
      </Pressable>

      <ReviewPanel segment={segment} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceMuted,
  },
  segment: { paddingHorizontal: Spacing.md, paddingVertical: 4, borderRadius: Radius.pill },
  segmentOn: { backgroundColor: Colors.primary },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md, alignItems: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  triangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: Colors.peachStrong,
  },
  lostSwatch: {
    width: 14,
    height: 10,
    borderRadius: 3,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  symptoms: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerSoft,
  },
  nightLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pressed: { backgroundColor: Colors.surfaceMuted },
  note: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
});
