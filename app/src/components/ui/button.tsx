import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Colors, MinTouchTarget, Radius, Spacing, type ThemeColor } from '@/constants/theme';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  /** Extra-tall button for the single most important action on a screen. */
  large?: boolean;
};

const VARIANTS: Record<
  ButtonVariant,
  { background: ThemeColor; pressed: ThemeColor; foreground: ThemeColor; border?: ThemeColor }
> = {
  primary: { background: 'primary', pressed: 'primaryPressed', foreground: 'onPrimary' },
  secondary: {
    background: 'surface',
    pressed: 'surfaceMuted',
    foreground: 'text',
    border: 'border',
  },
  danger: { background: 'danger', pressed: 'dangerPressed', foreground: 'onDanger' },
};

export function Button({
  label,
  variant = 'primary',
  icon,
  loading = false,
  large = false,
  disabled,
  ...rest
}: ButtonProps) {
  const tokens = VARIANTS[variant];
  const foreground = Colors[tokens.foreground];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        large && styles.large,
        {
          backgroundColor: Colors[pressed ? tokens.pressed : tokens.background],
          borderColor: tokens.border ? Colors[tokens.border] : 'transparent',
        },
        isDisabled && styles.disabled,
      ]}
      {...rest}>
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={foreground} />
        ) : (
          icon && <Icon name={icon} size={large ? 26 : 22} color={foreground} />
        )}
        <AppText variant={large ? 'heading' : 'bodyStrong'} style={{ color: foreground }}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MinTouchTarget,
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    justifyContent: 'center',
  },
  large: {
    minHeight: 68,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  disabled: {
    opacity: 0.5,
  },
});
