import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/motion/pressable-scale';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Feeling } from '@/features/check-in/feelings';
import { EcgStrip } from '@/features/doctor/components/ecg-strip';
import { ReviewPill } from '@/features/doctor/components/review-pill';
import type { FlaggedSegment } from '@/features/doctor/doctor-api';
import { useSegmentReview } from '@/features/doctor/review-store';
import { SEGMENT_META, segmentLength, segmentWhen } from '@/features/doctor/segment-meta';

/** A small fact on a grey chip, e.g. "HR 95–120 bpm". */
export function FactChip({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <AppText variant="label" color="textMuted">
        {label}
      </AppText>
      <AppText variant="label">{value}</AppText>
    </View>
  );
}

/**
 * One flagged segment: what the rule found, when, a 10-second ECG strip that
 * shows it, the patient's symptoms around that night and its review status.
 */
export function SegmentCard({
  segment,
  nightStartedAt,
  symptoms,
}: {
  segment: FlaggedSegment;
  nightStartedAt: string;
  symptoms: Feeling[];
}) {
  const { t } = useTranslation();
  const review = useSegmentReview(segment);
  const meta = SEGMENT_META[segment.label];
  const open = () => router.push({ pathname: '/segment/[id]', params: { id: segment.id } });

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t('doctor.openSegment', {
        label: t(`doctor.labels.${segment.label}`),
        when: segmentWhen(segment.nightOf, segment.at),
      })}
      onPress={open}
      style={styles.card}>
      <View style={styles.header}>
        <IconBadge icon={meta.icon} accent={meta.accent} size={40} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{t(`doctor.labels.${segment.label}`)}</AppText>
          <AppText variant="caption" color="textMuted">
            {t('doctor.nightOf', { when: segmentWhen(segment.nightOf, segment.at) })}
          </AppText>
        </View>
      </View>

      <EcgStrip
        nightId={segment.nightId}
        nightStartedAt={nightStartedAt}
        startSeconds={segment.strip.startSeconds}
        durationSeconds={segment.strip.durationSeconds}
        height={104}
      />

      <View style={styles.facts}>
        {segment.heartRate ? (
          <FactChip label={t('doctor.hr')} value={t('doctor.hrRange', segment.heartRate)} />
        ) : null}
        <FactChip label={t('doctor.length')} value={segmentLength(segment.durationSeconds)} />
        {segment.beatCount ? (
          <FactChip label={t('doctor.earlyBeats')} value={String(segment.beatCount)} />
        ) : null}
      </View>

      {symptoms.length > 0 ? (
        <View style={styles.symptoms}>
          <Icon name="symptoms" size={16} color={Colors.dangerStrong} />
          <AppText variant="caption" style={styles.flex}>
            {t('doctor.reported', {
              symptoms: symptoms.map((s) => t(`checkIn.feelings.${s}`)).join(', '),
            })}
          </AppText>
        </View>
      ) : null}

      {review.note ? (
        <View style={styles.note}>
          <Icon name="note" size={16} color={Colors.limeStrong} />
          <AppText variant="caption" style={styles.flex} numberOfLines={2}>
            {review.note}
          </AppText>
        </View>
      ) : null}

      <AppText variant="label" color="textMuted">
        {t(`doctor.rules.${segment.label}`)}
      </AppText>

      <View style={styles.footer}>
        <View style={styles.flex}>
          <ReviewPill state={review.state} />
        </View>
        <AppText variant="label" style={styles.link}>
          {review.state === 'reviewed' ? t('doctor.open') : t('doctor.review')}
        </AppText>
        <Icon name="chevronRight" size={16} color={Colors.primaryStrong} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  fact: {
    flexDirection: 'row',
    gap: Spacing.xs,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    backgroundColor: Colors.surfaceMuted,
  },
  symptoms: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.dangerSoft,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.limeSoft,
  },
  footer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  link: { color: Colors.primaryStrong },
});
