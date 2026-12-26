import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Screen } from '@/components/ui/screen';
import { Colors, Spacing, type Accent } from '@/constants/theme';
import { PROFILE_STEPS } from '@/features/onboarding/steps';
import { isDemoModeEnabled } from '@/features/profile/demo-profile';
import { useProfileStore } from '@/features/profile/profile-store';

const FEATURES = [
  { icon: 'heart', accent: 'rose', key: 'onboarding.welcome.featureUnderstand' },
  { icon: 'care', accent: 'lime', key: 'onboarding.welcome.featureReminders' },
  { icon: 'family', accent: 'sky', key: 'onboarding.welcome.featureHelp' },
] as const satisfies readonly { icon: IconName; accent: Accent; key: string }[];

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const loadDemoProfile = useProfileStore((state) => state.loadDemoProfile);

  const useDemoProfile = () => {
    loadDemoProfile();
    // Demo data has no contacts, so land on the contacts step to add a consenting person.
    router.push('/contacts');
  };

  return (
    <Screen
      safeBottom
      footer={
        <View style={styles.actions}>
          <Button
            label={t('onboarding.welcome.setUpProfile')}
            onPress={() => router.push(PROFILE_STEPS[0])}
          />
          {isDemoModeEnabled ? (
            <>
              <Button
                variant="secondary"
                label={t('onboarding.welcome.useDemo')}
                onPress={useDemoProfile}
              />
              <AppText variant="caption" color="textMuted" align="center">
                {t('onboarding.welcome.demoHint')}
              </AppText>
            </>
          ) : null}
        </View>
      }>
      <AppText variant="display" accessibilityRole="header">
        {t('onboarding.welcome.title')}
      </AppText>
      <AppText color="textMuted">{t('onboarding.welcome.intro')}</AppText>

      <Card>
        {FEATURES.map(({ icon, accent, key }) => (
          <View key={key} style={styles.featureRow}>
            <IconBadge icon={icon} accent={accent} />
            <AppText style={styles.featureText}>{t(key)}</AppText>
          </View>
        ))}
      </Card>

      <Card tone="surfaceMuted">
        <View style={styles.noteHeader}>
          <Icon name="info" color={Colors.textMuted} />
          <AppText variant="bodyStrong">{t('onboarding.welcome.noteTitle')}</AppText>
        </View>
        <AppText color="textMuted">{t('onboarding.welcome.note')}</AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.sm,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    paddingVertical: Spacing.xs,
  },
  featureText: {
    flex: 1,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
