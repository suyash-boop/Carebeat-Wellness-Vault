import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Colors, Spacing } from '@/constants/theme';
import { formatDateTime } from '@/features/profile/format';
import { useSyncStore } from '@/features/profile/sync-store';
import { useLanguage } from '@/hooks/use-language';
import { API_BASE_URL } from '@/lib/api/config';

/**
 * Honest backup status: "backed up" only after the server confirmed the save.
 * Everything is always kept on the phone regardless.
 */
export function SyncStatus() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { status, pending, lastSyncedAt } = useSyncStore();

  let icon: IconName;
  let message: string;
  if (!API_BASE_URL) {
    icon = 'phoneOnly';
    message = t('profile.sync.localOnly');
  } else if (status === 'syncing') {
    icon = 'cloudPending';
    message = t('profile.sync.syncing');
  } else if (pending || !lastSyncedAt) {
    icon = 'cloudPending';
    message = t('profile.sync.pending');
  } else {
    icon = 'cloudDone';
    message = t('profile.sync.synced', { time: formatDateTime(lastSyncedAt, language) });
  }

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <Icon name={icon} size={20} color={Colors.textMuted} />
      <AppText variant="caption" color="textMuted" style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  text: {
    flex: 1,
  },
});
