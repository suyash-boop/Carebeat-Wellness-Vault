import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { LANGUAGES, type Language } from '@/i18n/languages';

type LanguagePickerProps = {
  value: Language;
  onChange: (language: Language) => void;
};

export function LanguagePicker({ value, onChange }: LanguagePickerProps) {
  return (
    <View accessibilityRole="radiogroup" style={styles.group}>
      {LANGUAGES.map((language) => {
        const selected = language.code === value;
        return (
          <Pressable
            key={language.code}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={language.nativeName}
            onPress={() => onChange(language.code)}
            style={({ pressed }) => [
              styles.option,
              {
                backgroundColor: selected
                  ? Colors.primarySoft
                  : pressed
                    ? Colors.surfaceMuted
                    : Colors.surface,
                borderColor: selected ? Colors.primaryStrong : Colors.border,
              },
            ]}>
            <AppText variant="heading">{language.nativeName}</AppText>
            <Icon
              name={selected ? 'check' : 'circle'}
              size={28}
              color={selected ? Colors.primaryStrong : Colors.textMuted}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: Spacing.md,
  },
  option: {
    minHeight: MinTouchTarget + Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 2,
    paddingHorizontal: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
