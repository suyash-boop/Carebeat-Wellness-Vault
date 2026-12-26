import { useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { Field } from '@/components/form/field';
import { Colors, Fonts, MinTouchTarget, Radius, Spacing, Typography } from '@/constants/theme';
import type { ValidationErrorKey } from '@/features/profile/schema';

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  hint?: string;
  optional?: boolean;
  error?: ValidationErrorKey;
};

export function TextField({
  label,
  hint,
  optional,
  error,
  multiline,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Field label={label} hint={hint} optional={optional} error={error}>
      <TextInput
        accessibilityLabel={label}
        aria-invalid={Boolean(error)}
        placeholderTextColor={Colors.textMuted}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          {
            borderColor: error
              ? Colors.dangerStrong
              : focused
                ? Colors.primaryStrong
                : Colors.border,
          },
        ]}
        {...inputProps}
      />
    </Field>
  );
}

const styles = StyleSheet.create({
  input: {
    ...Typography.body,
    fontFamily: Fonts.sans,
    color: Colors.text,
    minHeight: MinTouchTarget,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  multiline: {
    minHeight: 120,
  },
});
