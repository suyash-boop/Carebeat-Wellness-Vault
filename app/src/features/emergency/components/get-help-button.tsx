import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';

/**
 * Persistent header action that opens the SOS screen. Lives in the header,
 * physically separate from the voice (Ask) button in the tab bar.
 */
export function GetHelpButton() {
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.getHelp')}
      accessibilityHint={t('common.getHelpHint')}
      hitSlop={8}
      onPress={() => router.push('/sos')}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: pressed ? Colors.dangerPressed : Colors.danger },
      ]}>
      <Icon name="emergency" size={18} color={Colors.onDanger} />
      <AppText variant="label" style={styles.label}>
        {t('common.getHelp')}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.pill,
  },
  label: {
    fontSize: 15,
    color: Colors.onDanger,
  },
});
