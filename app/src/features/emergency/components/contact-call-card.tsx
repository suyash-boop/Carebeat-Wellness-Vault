import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import type { DialResult } from '@/features/emergency/dialer';
import { DIAL_STATUS_KEYS } from '@/features/emergency/dial-status';
import { useEmergencyDial } from '@/features/emergency/use-emergency-dial';
import type { EmergencyContact } from '@/features/profile/schema';
import { formatIndianMobile } from '@/lib/phone';

/** One emergency contact with a call button and the honest result of the last dial attempt. */
export function ContactCallCard({
  contact,
  onDialResult,
}: {
  contact: EmergencyContact;
  onDialResult?: (result: DialResult) => void;
}) {
  const { t } = useTranslation();
  const { dial, result, isDialing } = useEmergencyDial(contact.phone, onDialResult);
  const displayPhone = formatIndianMobile(contact.phone);

  return (
    <View style={styles.container}>
      <Button
        variant="secondary"
        icon="phone"
        label={t('sos.callContact', { name: contact.name })}
        loading={isDialing}
        onPress={dial}
      />
      <AppText variant="caption" color="textMuted">
        {`${contact.relationship} · ${displayPhone}`}
      </AppText>
      {result ? (
        <AppText color="textMuted" accessibilityLiveRegion="polite" role="status">
          {t(DIAL_STATUS_KEYS[result], { number: displayPhone })}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
});
