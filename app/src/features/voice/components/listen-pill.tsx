import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { ReadAloudState } from '@/features/voice/use-read-aloud';
import { impactFeedback } from '@/lib/haptics';

/** "Listen" / "Stop" control for reading a block of text aloud. */
export function ListenPill({
  state,
  disabled = false,
  onPress,
}: {
  state: ReadAloudState;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const label =
    state === 'playing'
      ? t('assistant.stopListening')
      : state === 'loading'
        ? t('assistant.loading')
        : t('assistant.listen');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: state === 'loading', disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => {
        impactFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor:
            state === 'playing'
              ? Colors.primaryStrong
              : pressed
                ? Colors.primaryPressed
                : Colors.surface,
        },
        disabled && styles.disabled,
      ]}>
      {state === 'loading' ? (
        <ActivityIndicator size="small" color={Colors.primaryStrong} />
      ) : (
        <Icon
          name={state === 'playing' ? 'stop' : 'speaker'}
          size={18}
          color={state === 'playing' ? Colors.surface : Colors.primaryStrong}
        />
      )}
      <AppText variant="label" style={state === 'playing' ? styles.onStrong : undefined}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 40,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
  },
  onStrong: {
    color: Colors.surface,
  },
  disabled: {
    opacity: 0.5,
  },
});
