import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { PROFILE_STEPS, stepNumber, type ProfileStep } from '@/features/onboarding/steps';

type StepLayoutProps = {
  step: ProfileStep;
  title: string;
  subtitle?: string;
  primaryLabel?: string;
  onPrimary: () => void;
  children: ReactNode;
};

/** Shared frame for profile setup steps: progress, title and a pinned primary action. */
export function StepLayout({
  step,
  title,
  subtitle,
  primaryLabel,
  onPrimary,
  children,
}: StepLayoutProps) {
  const { t } = useTranslation();
  const current = stepNumber(step);
  const total = PROFILE_STEPS.length;

  return (
    <Screen
      safeBottom
      footer={<Button label={primaryLabel ?? t('common.continue')} onPress={onPrimary} />}>
      <View style={styles.progress}>
        <AppText variant="label" color="textMuted">
          {t('common.stepOf', { current, total })}
        </AppText>
        <View
          style={styles.track}
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={current}>
          <View style={[styles.fill, { width: `${(current / total) * 100}%` }]} />
        </View>
      </View>

      <View style={styles.titles}>
        <AppText variant="display" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? <AppText color="textMuted">{subtitle}</AppText> : null}
      </View>

      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: {
    gap: Spacing.sm,
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  titles: {
    gap: Spacing.sm,
  },
});
