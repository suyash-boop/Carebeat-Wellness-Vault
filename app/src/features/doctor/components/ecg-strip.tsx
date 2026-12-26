import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { LoadError } from '@/components/ui/load-error';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { fetchEcgStrip } from '@/features/doctor/doctor-api';
import { Waveform } from '@/features/ecg/components/waveform';
import { useApiQuery } from '@/hooks/use-api-query';

const clock = (iso: string, offsetSeconds: number) =>
  new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(Date.parse(iso) + offsetSeconds * 1_000));

/**
 * A stretch of one night's ECG with early beats pointed out and lost contact
 * greyed, plus its clock times underneath.
 */
export function EcgStrip({
  nightId,
  nightStartedAt,
  startSeconds,
  durationSeconds,
  height = 120,
  highlight,
}: {
  nightId: string;
  nightStartedAt: string;
  startSeconds: number;
  durationSeconds: number;
  height?: number;
  /** The flagged stretch to shade (s into the night). */
  highlight?: { startSeconds: number; endSeconds: number };
}) {
  const { t } = useTranslation();
  const strip = useApiQuery(`strip:${nightId}:${startSeconds}:${durationSeconds}`, () =>
    fetchEcgStrip(nightId, startSeconds, durationSeconds),
  );
  const data = strip.data;

  if (!data) {
    return (
      <View style={[styles.placeholder, { height }]}>
        {strip.error ? (
          <LoadError
            message={t('doctor.stripError')}
            retryLabel={t('ecg.retry')}
            onRetry={strip.reload}
          />
        ) : (
          <ActivityIndicator color={Colors.primaryStrong} />
        )}
      </View>
    );
  }

  const end = data.startSeconds + data.durationSeconds;
  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.gap}>
      <Waveform
        samples={data.samples}
        sampleRateHz={data.sampleRateHz}
        startSeconds={data.startSeconds}
        height={height}
        markers={data.earlyBeats}
        highlights={[
          ...(highlight && highlight.endSeconds - highlight.startSeconds < data.durationSeconds * 3
            ? [{ ...highlight, tone: 'flag' as const }]
            : []),
          ...data.lostRanges.map(([s, e]) => ({
            startSeconds: s,
            endSeconds: e,
            tone: 'lost' as const,
          })),
        ]}
        accessibilityLabel={t('doctor.stripA11y', {
          start: clock(nightStartedAt, data.startSeconds),
          seconds: data.durationSeconds,
          early: data.earlyBeats.length,
        })}
      />
      <View style={styles.axis}>
        <AppText variant="label" color="textMuted">
          {clock(nightStartedAt, data.startSeconds)}
        </AppText>
        <AppText variant="label" color="textMuted">
          {t('doctor.stripScale', { seconds: data.durationSeconds })}
        </AppText>
        <AppText variant="label" color="textMuted">
          {clock(nightStartedAt, end)}
        </AppText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.xs },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
});
