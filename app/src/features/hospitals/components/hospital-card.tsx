import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { IconBadge } from '@/components/ui/icon-badge';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { DIAL_STATUS_KEYS } from '@/features/emergency/dial-status';
import { useEmergencyDial } from '@/features/emergency/use-emergency-dial';
import type { NearbyHospital } from '@/features/hospitals/hospitals-api';
import { formatDistance } from '@/features/hospitals/format';
import { useLanguage } from '@/hooks/use-language';

function Tag({ label, tone }: { label: string; tone: 'rose' | 'primary' }) {
  return (
    <View
      style={[
        styles.tag,
        { backgroundColor: tone === 'rose' ? Colors.dangerSoft : Colors.primarySoft },
      ]}>
      <AppText variant="label">{label}</AppText>
    </View>
  );
}

type HospitalCardProps = {
  hospital: NearbyHospital;
  /** Hides the address and call button, for the short list on the Get Help screen. */
  compact?: boolean;
};

/** One hospital: what map data says about it, and how to get there. */
export function HospitalCard({ hospital, compact = false }: HospitalCardProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { dial, result, isDialing } = useEmergencyDial(hospital.phone ?? '');

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <IconBadge icon="hospital" accent={hospital.emergency ? 'rose' : 'sky'} size={44} />
        <View style={styles.titles}>
          <AppText variant="bodyStrong">{hospital.name}</AppText>
          {!compact && hospital.address ? (
            <AppText variant="caption" color="textMuted">
              {hospital.address}
            </AppText>
          ) : null}
        </View>
        <View style={styles.distance}>
          <AppText variant="label">{formatDistance(hospital.distanceKm, language)}</AppText>
        </View>
      </View>

      {hospital.emergency || hospital.cardiology ? (
        <View style={styles.tags}>
          {hospital.emergency ? <Tag tone="rose" label={t('hospitals.emergencyListed')} /> : null}
          {hospital.cardiology ? (
            <Tag tone="primary" label={t('hospitals.cardiologyListed')} />
          ) : null}
        </View>
      ) : null}

      <View style={styles.actions}>
        <View style={styles.action}>
          <Button
            variant="secondary"
            icon="directions"
            label={t('hospitals.directions')}
            accessibilityLabel={t('hospitals.directionsTo', { name: hospital.name })}
            onPress={() => void Linking.openURL(hospital.directionsUrl).catch(() => undefined)}
          />
        </View>
        {!compact && hospital.phone ? (
          <View style={styles.action}>
            <Button
              variant="secondary"
              icon="phone"
              label={t('hospitals.call')}
              accessibilityLabel={t('hospitals.callHospital', { name: hospital.name })}
              loading={isDialing}
              onPress={dial}
            />
          </View>
        ) : null}
      </View>
      {result ? (
        <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
          {t(DIAL_STATUS_KEYS[result], { number: hospital.phone ?? '' })}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  titles: {
    flex: 1,
    gap: 2,
  },
  distance: {
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tag: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  action: {
    flex: 1,
  },
});
