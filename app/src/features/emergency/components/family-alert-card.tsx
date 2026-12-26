import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useSosLocation } from '@/features/emergency/use-sos-location';
import { openWhatsApp, type WhatsAppResult } from '@/features/emergency/whatsapp';
import type { EmergencyContact } from '@/features/profile/schema';
import { useLanguage } from '@/hooks/use-language';
import { impactFeedback } from '@/lib/haptics';

const LOCALES = { en: 'en-IN', hi: 'hi-IN' } as const;

/**
 * "Alert family on WhatsApp": one tap opens WhatsApp with the SOS message
 * already written for the next contact; the patient presses Send there and
 * comes back for the next one. Statuses say "opened", never "sent".
 */
export function FamilyAlertCard({
  contacts,
  patientName,
  onResult,
}: {
  contacts: EmergencyContact[];
  patientName: string;
  onResult: (contact: EmergencyContact, result: WhatsAppResult) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { location, requestLocation } = useSosLocation();
  const [results, setResults] = useState<Record<string, WhatsAppResult>>({});
  const [opening, setOpening] = useState(false);

  const next = contacts.find((contact) => results[contact.id] !== 'handed_off');
  const openedCount = contacts.filter((c) => results[c.id] === 'handed_off').length;

  const message = () => {
    const time = new Intl.DateTimeFormat(LOCALES[language], {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date());
    const lines = [t('sos.whatsapp.message', { name: patientName, time })];
    if (location.state === 'ready') {
      lines.push(t('sos.whatsapp.locationLine', { url: location.mapsUrl }));
    }
    return lines.join('\n\n');
  };

  const alert = async (contact: EmergencyContact) => {
    impactFeedback();
    setOpening(true);
    const result = await openWhatsApp(contact.phone, message());
    setOpening(false);
    setResults((current) => ({ ...current, [contact.id]: result }));
    onResult(contact, result);
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View style={styles.badge}>
          <Icon name="send" size={20} color={Colors.limeStrong} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading" accessibilityRole="header">
            {t('sos.whatsapp.title')}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {t('sos.whatsapp.subtitle')}
          </AppText>
        </View>
      </View>

      {next ? (
        <Button
          large
          icon="send"
          label={
            openedCount === 0
              ? t('sos.whatsapp.send', { name: next.name })
              : t('sos.whatsapp.sendNext', { name: next.name })
          }
          loading={opening}
          onPress={() => void alert(next)}
        />
      ) : (
        <Animated.View entering={FadeIn} style={styles.done}>
          <Icon name="check" size={22} color={Colors.limeStrong} />
          <AppText style={styles.flex}>{t('sos.whatsapp.allOpened')}</AppText>
        </Animated.View>
      )}

      <View style={styles.list}>
        {contacts.map((contact) => {
          const result = results[contact.id];
          return (
            <View key={contact.id} style={styles.row}>
              <AppText style={styles.flex} numberOfLines={1}>
                {contact.name}
              </AppText>
              {result ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('sos.whatsapp.resend', { name: contact.name })}
                  onPress={() => void alert(contact)}
                  style={[
                    styles.status,
                    {
                      backgroundColor:
                        result === 'handed_off' ? Colors.limeSoft : Colors.dangerSoft,
                    },
                  ]}>
                  <AppText variant="label">
                    {result === 'handed_off'
                      ? t('sos.whatsapp.opened')
                      : t('sos.whatsapp.unavailable')}
                  </AppText>
                </Pressable>
              ) : (
                <AppText variant="label" color="textMuted">
                  {t('sos.whatsapp.notYet')}
                </AppText>
              )}
            </View>
          );
        })}
      </View>

      {location.state === 'ready' ? (
        <View style={styles.locationRow}>
          <Icon name="location" size={16} color={Colors.limeStrong} />
          <AppText variant="caption" color="textMuted">
            {t('sos.whatsapp.locationIncluded')}
          </AppText>
        </View>
      ) : location.state === 'locating' ? (
        <AppText variant="caption" color="textMuted">
          {t('sos.whatsapp.locating')}
        </AppText>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => void requestLocation()}
          style={styles.locationRow}>
          <Icon name="location" size={16} color={Colors.primaryStrong} />
          <AppText variant="caption" style={styles.link}>
            {location.state === 'denied'
              ? t('sos.whatsapp.locationDenied')
              : location.state === 'unavailable'
                ? t('sos.whatsapp.locationRetry')
                : t('sos.whatsapp.addLocation')}
          </AppText>
        </Pressable>
      )}

      <AppText variant="caption" color="textMuted">
        {t('sos.whatsapp.note')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { gap: Spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  badge: {
    width: 48,
    height: 48,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.limeSoft,
  },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.limeSoft,
  },
  list: { gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 32 },
  status: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
  },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, minHeight: 32 },
  link: { color: Colors.primaryStrong },
});
