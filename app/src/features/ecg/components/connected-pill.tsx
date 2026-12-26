import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, Radius, Spacing } from '@/constants/theme';

/** Small "Connected" pill with a green status dot, for the CarePatch rows. */
export function ConnectedPill({ onTinted = false }: { onTinted?: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={[styles.pill, { backgroundColor: onTinted ? Colors.surface : Colors.limeSoft }]}>
      <View style={styles.dot} />
      <AppText variant="label">{t('carepatch.connected')}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.limeStrong,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
});
