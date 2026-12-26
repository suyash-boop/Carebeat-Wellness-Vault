import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';
import { LanguagePicker } from '@/features/settings/components/language-picker';
import { DEFAULT_LANGUAGE, isLanguage, LANGUAGES } from '@/i18n/languages';
import { useSettingsStore } from '@/stores/settings-store';

export default function LanguageScreen() {
  const { t, i18n } = useTranslation();
  const setLanguage = useSettingsStore((state) => state.setLanguage);
  const selected = isLanguage(i18n.language) ? i18n.language : DEFAULT_LANGUAGE;

  const handleContinue = () => {
    // Persist even when the user keeps the device-detected default.
    setLanguage(selected);
    router.push('/welcome');
  };

  return (
    <Screen safeBottom footer={<Button label={t('common.continue')} onPress={handleContinue} />}>
      {/* Shown in every language so the user can find their own before choosing. */}
      <View style={styles.titles} accessibilityRole="header">
        {LANGUAGES.map(({ code }) => (
          <AppText key={code} variant="title">
            {i18n.getFixedT(code)('onboarding.language.title')}
          </AppText>
        ))}
      </View>
      <AppText color="textMuted">{t('onboarding.language.subtitle')}</AppText>

      <LanguagePicker value={selected} onChange={setLanguage} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  titles: {
    gap: Spacing.xs,
  },
});
