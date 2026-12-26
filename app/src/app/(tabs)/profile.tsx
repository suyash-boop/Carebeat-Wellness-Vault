import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { IconBadge } from '@/components/ui/icon-badge';
import { ListRow } from '@/components/ui/list-row';
import { Screen } from '@/components/ui/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { ConnectedPill } from '@/features/ecg/components/connected-pill';
import { SyncStatus } from '@/features/profile/components/sync-status';
import { useProfileStore } from '@/features/profile/profile-store';
import { BackendHealth } from '@/features/settings/components/backend-health';
import { LanguagePicker } from '@/features/settings/components/language-picker';
import { useLanguage } from '@/hooks/use-language';
import { formatIndianMobile } from '@/lib/phone';
import { useSettingsStore } from '@/stores/settings-store';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const basics = useProfileStore((state) => state.basics);
  const contacts = useProfileStore((state) => state.contacts);
  const setLanguage = useSettingsStore((state) => state.setLanguage);
  // Restarting flips the root guard back to onboarding; saved answers are prefilled.
  const restartOnboarding = useSettingsStore((state) => state.restartOnboarding);
  const version = Constants.expoConfig?.version;

  return (
    <Screen>
      <Card style={styles.summary}>
        <View style={styles.avatar}>
          <AppText variant="title" style={{ color: Colors.primaryStrong }}>
            {basics?.preferredName.charAt(0).toUpperCase() ?? '?'}
          </AppText>
        </View>
        <View style={styles.summaryText}>
          <AppText variant="title">{basics?.preferredName ?? t('profile.noProfile')}</AppText>
          {basics ? (
            <AppText color="textMuted">{t('profile.age', { age: basics.age })}</AppText>
          ) : null}
        </View>
      </Card>

      <Button
        variant="secondary"
        icon="profile"
        label={t('profile.editProfile')}
        onPress={restartOnboarding}
      />
      <SyncStatus />

      <Card>
        <View style={styles.sectionHeader}>
          <IconBadge icon="family" accent="sky" />
          <AppText variant="heading" accessibilityRole="header">
            {t('profile.contactsTitle')}
          </AppText>
        </View>
        {contacts.length === 0 ? (
          <AppText color="textMuted">{t('profile.noContacts')}</AppText>
        ) : (
          contacts.map((contact) => (
            <ListRow
              key={contact.id}
              title={contact.name}
              subtitle={`${contact.relationship} · ${formatIndianMobile(contact.phone)}`}
            />
          ))
        )}
      </Card>

      <Card>
        <View style={styles.sectionHeader}>
          <IconBadge icon="patch" accent="primary" />
          <AppText variant="heading" accessibilityRole="header">
            {t('profile.devicesTitle')}
          </AppText>
        </View>
        <ListRow
          title="CarePatch"
          subtitle={t('profile.carepatchStatus')}
          trailing={<ConnectedPill />}
        />
      </Card>

      <Card>
        <View style={styles.sectionHeader}>
          <IconBadge icon="language" accent="primary" />
          <AppText variant="heading" accessibilityRole="header">
            {t('profile.languageTitle')}
          </AppText>
        </View>
        <LanguagePicker value={language} onChange={setLanguage} />
      </Card>

      <BackendHealth />

      {version ? (
        <AppText variant="caption" color="textMuted" align="center">
          {t('profile.version', { version })}
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryText: {
    flex: 1,
    gap: 2,
    alignItems: 'flex-start',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
});
