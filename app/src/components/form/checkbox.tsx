import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import type { ValidationErrorKey } from '@/features/profile/schema';

type CheckboxProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: ValidationErrorKey;
};

export function Checkbox({ label, checked, onChange, error }: CheckboxProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        onPress={() => onChange(!checked)}
        style={styles.row}>
        <View
          style={[
            styles.box,
            {
              backgroundColor: checked ? Colors.primary : Colors.surface,
              borderColor: error
                ? Colors.dangerStrong
                : checked
                  ? Colors.primaryStrong
                  : Colors.border,
            },
          ]}>
          {checked ? <Icon name="checkmark" size={18} color={Colors.primaryStrong} /> : null}
        </View>
        <AppText style={styles.label}>{label}</AppText>
      </Pressable>
      {error ? (
        <AppText variant="caption" color="errorText" role="alert" accessibilityLiveRegion="polite">
          {t(error)}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: MinTouchTarget,
  },
  box: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm - 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
  },
});
