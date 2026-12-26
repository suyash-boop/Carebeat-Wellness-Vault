import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { ReviewState } from '@/features/doctor/doctor-api';

/** "Reviewed" in green, otherwise "Awaiting review" in peach. */
export function ReviewPill({ state }: { state: ReviewState }) {
  const { t } = useTranslation();
  const reviewed = state === 'reviewed';
  return (
    <View style={[styles.pill, { backgroundColor: reviewed ? Colors.limeSoft : Colors.peachSoft }]}>
      {reviewed ? (
        <Icon name="checkmark" size={14} color={Colors.limeStrong} />
      ) : (
        <View style={styles.dot} />
      )}
      <AppText variant="label">{reviewed ? t('doctor.reviewed') : t('doctor.awaiting')}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.peachStrong,
  },
});
