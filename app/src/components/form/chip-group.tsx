import { Pressable, StyleSheet, View } from 'react-native';

import { Field } from '@/components/form/field';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { ValidationErrorKey } from '@/features/profile/schema';

export type ChipOption<T extends string> = { value: T; label: string };

type BaseProps<T extends string> = {
  label: string;
  hint?: string;
  optional?: boolean;
  error?: ValidationErrorKey;
  options: readonly ChipOption<T>[];
};

type SingleProps<T extends string> = BaseProps<T> & {
  multiple?: false;
  value: T | null;
  onChange: (value: T | null) => void;
};

type MultipleProps<T extends string> = BaseProps<T> & {
  multiple: true;
  value: readonly T[];
  onChange: (value: T[]) => void;
};

/** Wrapping pill chips for single or multiple choice. Tapping a selected single chip clears it. */
export function ChipGroup<T extends string>(props: SingleProps<T> | MultipleProps<T>) {
  const { label, hint, optional, error, options } = props;

  const isSelected = (value: T) =>
    props.multiple ? props.value.includes(value) : props.value === value;

  const toggle = (value: T) => {
    if (props.multiple) {
      props.onChange(
        props.value.includes(value)
          ? props.value.filter((item) => item !== value)
          : [...props.value, value],
      );
    } else {
      props.onChange(props.value === value ? null : value);
    }
  };

  return (
    <Field label={label} hint={hint} optional={optional} error={error}>
      <View
        accessibilityRole={props.multiple ? undefined : 'radiogroup'}
        accessibilityLabel={label}
        style={styles.group}>
        {options.map((option) => {
          const selected = isSelected(option.value);
          return (
            <Pressable
              key={option.value}
              accessibilityRole={props.multiple ? 'checkbox' : 'radio'}
              accessibilityState={{ checked: selected }}
              accessibilityLabel={option.label}
              onPress={() => toggle(option.value)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: selected
                    ? Colors.primary
                    : pressed
                      ? Colors.surfaceMuted
                      : Colors.surface,
                  borderColor: selected ? Colors.primaryStrong : Colors.border,
                },
              ]}>
              {selected ? <Icon name="check" size={18} color={Colors.primaryStrong} /> : null}
              <AppText variant="body">{option.label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
  },
});
