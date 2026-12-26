import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { HeaderCloseButton } from '@/components/navigation/header-close-button';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Screen } from '@/components/ui/screen';
import { Colors, Fonts, MinTouchTarget, Radius, Spacing, Typography } from '@/constants/theme';
import { EMERGENCY_NUMBER } from '@/features/emergency/constants';
import { DIAL_STATUS_KEYS } from '@/features/emergency/dial-status';
import { useEmergencyDial } from '@/features/emergency/use-emergency-dial';
import { HospitalCard } from '@/features/hospitals/components/hospital-card';
import { useHospitalsStore } from '@/features/hospitals/hospitals-store';
import { useHospitalSearch } from '@/features/hospitals/use-hospital-search';
import { formatDateTime } from '@/features/profile/format';
import { useLanguage } from '@/hooks/use-language';

/** 112 stays above the search (hospitals never above the dial action). */
function EmergencyStrip() {
  const { t } = useTranslation();
  const { dial, result, isDialing } = useEmergencyDial(EMERGENCY_NUMBER);
  return (
    <Card tone="dangerSoft" style={styles.gapMd}>
      <AppText variant="bodyStrong">{t('hospitals.emergencyFirst')}</AppText>
      <Button
        variant="danger"
        icon="phone"
        label={t('sos.callEmergency', { number: EMERGENCY_NUMBER })}
        loading={isDialing}
        onPress={dial}
      />
      {result ? (
        <AppText color="textMuted" accessibilityLiveRegion="polite">
          {t(DIAL_STATUS_KEYS[result], { number: EMERGENCY_NUMBER })}
        </AppText>
      ) : null}
    </Card>
  );
}

export default function HospitalsScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const saved = useHospitalsStore((state) => state.saved);
  const { state, error, searchNearMe, searchArea } = useHospitalSearch();
  const [area, setArea] = useState('');
  const busy = state !== 'idle';

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const submitArea = () => void searchArea(area);

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <HeaderCloseButton onPress={close} /> }} />
      <Screen safeBottom>
        <EmergencyStrip />

        <Card style={styles.gapLg}>
          <View style={styles.row}>
            <IconBadge icon="hospital" accent="sky" />
            <AppText variant="heading" accessibilityRole="header" style={styles.flex}>
              {t('hospitals.findTitle')}
            </AppText>
          </View>
          <Button
            icon="location"
            label={
              state === 'locating'
                ? t('hospitals.locating')
                : state === 'searching'
                  ? t('hospitals.searching')
                  : t('hospitals.useLocation')
            }
            loading={busy}
            onPress={() => void searchNearMe()}
          />
          <AppText variant="caption" color="textMuted">
            {t('hospitals.locationNote')}
          </AppText>

          <View style={styles.row}>
            <TextInput
              accessibilityLabel={t('hospitals.areaLabel')}
              placeholder={t('hospitals.areaPlaceholder')}
              placeholderTextColor={Colors.textMuted}
              value={area}
              onChangeText={setArea}
              onSubmitEditing={submitArea}
              returnKeyType="search"
              maxLength={120}
              editable={!busy}
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('hospitals.searchArea')}
              disabled={busy || area.trim().length < 2}
              onPress={submitArea}
              style={({ pressed }) => [
                styles.searchButton,
                { backgroundColor: pressed ? Colors.primaryPressed : Colors.primary },
                (busy || area.trim().length < 2) && styles.dimmed,
              ]}>
              <Icon name="search" size={24} color={Colors.primaryStrong} />
            </Pressable>
          </View>

          {error ? (
            <AppText color="errorText" accessibilityLiveRegion="polite">
              {t(`hospitals.errors.${error}`)}
            </AppText>
          ) : null}
        </Card>

        {saved ? (
          <View style={styles.gapMd}>
            <View>
              <AppText variant="heading" accessibilityRole="header">
                {saved.areaLabel
                  ? t('hospitals.resultsNearArea', { area: saved.areaLabel })
                  : t('hospitals.resultsNearYou')}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {t('hospitals.updated', { time: formatDateTime(saved.savedAt, language) })}
              </AppText>
            </View>

            {saved.hospitals.length === 0 ? (
              <Card>
                <AppText color="textMuted">{t('hospitals.noneFound')}</AppText>
              </Card>
            ) : (
              saved.hospitals.map((hospital) => (
                <HospitalCard key={hospital.id} hospital={hospital} />
              ))
            )}

            <AppText variant="caption" color="textMuted">
              {t('hospitals.disclaimer')} {saved.attribution}
            </AppText>
          </View>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  gapMd: {
    gap: Spacing.md,
  },
  gapLg: {
    gap: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  flex: {
    flex: 1,
  },
  input: {
    ...Typography.body,
    fontFamily: Fonts.sans,
    color: Colors.text,
    flex: 1,
    minHeight: MinTouchTarget,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
  },
  searchButton: {
    width: MinTouchTarget,
    height: MinTouchTarget,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: {
    opacity: 0.5,
  },
});
