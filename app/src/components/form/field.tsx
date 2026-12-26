import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Spacing } from '@/constants/theme';
import type { ValidationErrorKey } from '@/features/profile/schema';

type FieldProps = {
  label: string;
  hint?: string;
  optional?: boolean;
  error?: ValidationErrorKey;
  children: ReactNode;
};

/** Label, hint and error wrapper shared by every form control. */
export function Field({ label, hint, optional = false, error, children }: FieldProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.field}>
      <AppText variant="bodyStrong">
        {label}
        {optional ? (
          <AppText color="textMuted" style={styles.optional}>
            {` · ${t('common.optional')}`}
          </AppText>
        ) : null}
      </AppText>
      {hint ? (
        <AppText variant="caption" color="textMuted">
          {hint}
        </AppText>
      ) : null}
      {children}
      {error ? (
        <AppText variant="caption" color="errorText" role="alert" accessibilityLiveRegion="polite">
          {t(error)}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.sm,
  },
  optional: {
    fontWeight: '400',
  },
});
