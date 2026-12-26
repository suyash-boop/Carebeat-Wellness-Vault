import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';
import { IconBadge } from '@/components/ui/icon-badge';
import { LoadError } from '@/components/ui/load-error';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { fetchClinicianSummary } from '@/features/doctor/doctor-api';
import { useApiQuery } from '@/hooks/use-api-query';

/** Splits the summary into sentences for a scannable list; "0.5" style decimals stay whole. */
const sentences = (text: string) =>
  (text.match(/[^.]+(?:\.(?!\d)|$)/g) ?? [text]).map((s) => s.trim()).filter(Boolean);

/** Two weeks condensed for the clinician, by AI, from CareBeat's own figures. */
export function ClinicianSummaryCard({ latestNightId }: { latestNightId: string }) {
  const { t } = useTranslation();
  const summary = useApiQuery(`clinician-summary:${latestNightId}`, fetchClinicianSummary);

  return (
    <Card tone="primarySoft" style={styles.card}>
      <View style={styles.row}>
        <IconBadge icon="sparkle" accent="primary" onTinted size={40} />
        <View style={styles.flex}>
          <AppText variant="heading" accessibilityRole="header">
            {t('doctor.summaryTitle')}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {t('doctor.summaryPeriod')}
          </AppText>
        </View>
      </View>
      {summary.data ? (
        <Animated.View entering={FadeIn.duration(300)} style={styles.body}>
          <View style={styles.highlights}>
            {summary.data.highlights.map((highlight) => (
              <View key={highlight} style={styles.highlight}>
                <AppText variant="label">{highlight}</AppText>
              </View>
            ))}
          </View>
          <View style={styles.points}>
            {sentences(summary.data.summary).map((sentence) => (
              <View key={sentence} style={styles.point}>
                <View style={styles.bullet} />
                <AppText variant="caption" style={styles.flex}>
                  {sentence}
                </AppText>
              </View>
            ))}
          </View>
        </Animated.View>
      ) : summary.error ? (
        <LoadError
          message={t('doctor.summaryError')}
          retryLabel={t('ecg.retry')}
          onRetry={summary.reload}
        />
      ) : (
        <View style={styles.row}>
          <ActivityIndicator color={Colors.primaryStrong} />
          <AppText color="textMuted">{t('doctor.summaryWriting')}</AppText>
        </View>
      )}
      <AppText variant="caption" color="textMuted">
        {t('doctor.summaryNote')}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  body: { gap: Spacing.md },
  points: { gap: Spacing.sm },
  point: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  bullet: {
    width: 6,
    height: 6,
    marginTop: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryStrong,
  },
  highlights: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  highlight: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
});
