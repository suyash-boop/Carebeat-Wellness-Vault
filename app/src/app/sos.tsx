import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { HeaderCloseButton } from '@/components/navigation/header-close-button';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { IconBadge } from '@/components/ui/icon-badge';
import { Screen } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';
import { ContactCallCard } from '@/features/emergency/components/contact-call-card';
import { FamilyAlertCard } from '@/features/emergency/components/family-alert-card';
import { EMERGENCY_NUMBER } from '@/features/emergency/constants';
import { DIAL_STATUS_KEYS } from '@/features/emergency/dial-status';
import { useEmergencyDial } from '@/features/emergency/use-emergency-dial';
import { useSosIncident } from '@/features/emergency/use-sos-incident';
import { HospitalCard } from '@/features/hospitals/components/hospital-card';
import { shortlist, useHospitalsStore } from '@/features/hospitals/hospitals-store';
import { useProfileStore } from '@/features/profile/profile-store';

/**
 * Emergency screen. Works fully offline and never depends on the backend or AI:
 * contacts are read from on-device storage.
 * Order: urgent message → call 112 → alert
 * family on WhatsApp → call family → nearby hospitals. Each visit and dial result is logged in the background.
 */

const SOS_HOSPITALS = 3;

export default function SosScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ trigger?: string }>();
  const logAttempt = useSosIncident(params.trigger === 'assistant' ? 'assistant' : 'get_help');
  const { dial, result, isDialing } = useEmergencyDial(EMERGENCY_NUMBER, (outcome) =>
    logAttempt({ channel: 'call_emergency', outcome }),
  );
  const contacts = useProfileStore((state) => state.contacts);
  const patientName = useProfileStore((state) => state.basics?.preferredName) ?? '';
  const saved = useHospitalsStore((state) => state.saved);
  const hospitals = saved ? shortlist(saved.hospitals, SOS_HOSPITALS) : [];

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <HeaderCloseButton onPress={close} /> }} />
      <Screen safeBottom>
        <Card style={styles.urgentCard}>
          <IconBadge icon="emergency" accent="rose" size={56} />
          <AppText variant="title" accessibilityRole="header">
            {t('sos.urgentTitle')}
          </AppText>
          <AppText>{t('sos.urgentBody', { number: EMERGENCY_NUMBER })}</AppText>
        </Card>

        <View style={styles.callSection}>
          <Button
            large
            variant="danger"
            icon="phone"
            label={t('sos.callEmergency', { number: EMERGENCY_NUMBER })}
            loading={isDialing}
            onPress={dial}
          />
          {result ? (
            <AppText color="textMuted" accessibilityLiveRegion="polite" role="status">
              {t(DIAL_STATUS_KEYS[result], { number: EMERGENCY_NUMBER })}
            </AppText>
          ) : null}
        </View>

        {contacts.length > 0 ? (
          <Card style={styles.familyCard}>
            <FamilyAlertCard
              contacts={contacts}
              patientName={patientName || t('sos.whatsapp.someone')}
              onResult={(contact, outcome) =>
                logAttempt({ channel: 'whatsapp_contact', outcome, contactClientId: contact.id })
              }
            />
          </Card>
        ) : null}

        <Card style={styles.familyCard}>
          <View style={styles.cardHeader}>
            <IconBadge icon="family" accent="sky" />
            <AppText variant="heading" accessibilityRole="header">
              {t('sos.familyTitle')}
            </AppText>
          </View>
          {contacts.length === 0 ? (
            <AppText color="textMuted">{t('sos.familyEmpty')}</AppText>
          ) : (
            contacts.map((contact) => (
              <ContactCallCard
                key={contact.id}
                contact={contact}
                onDialResult={(outcome) =>
                  logAttempt({ channel: 'call_contact', outcome, contactClientId: contact.id })
                }
              />
            ))
          )}
        </Card>

        <View style={styles.hospitalSection}>
          <View style={styles.cardHeader}>
            <IconBadge icon="hospital" accent="sky" />
            <AppText variant="heading" accessibilityRole="header">
              {t('sos.hospitalsTitle')}
            </AppText>
          </View>
          {hospitals.length > 0 ? (
            hospitals.map((hospital) => (
              <HospitalCard key={hospital.id} hospital={hospital} compact />
            ))
          ) : (
            <AppText color="textMuted">
              {t('sos.hospitalsEmpty', { number: EMERGENCY_NUMBER })}
            </AppText>
          )}
          <Button
            variant="secondary"
            icon="hospital"
            label={hospitals.length > 0 ? t('sos.hospitalsMore') : t('sos.hospitalsFind')}
            onPress={() => router.push('/hospitals')}
          />
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  urgentCard: {
    gap: Spacing.md,
  },
  callSection: {
    gap: Spacing.md,
  },
  familyCard: {
    gap: Spacing.lg,
  },
  hospitalSection: {
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
