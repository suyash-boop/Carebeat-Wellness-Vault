import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { PressableScale } from '@/components/motion/pressable-scale';
import { HeaderCloseButton } from '@/components/navigation/header-close-button';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { localDay, saveCheckIn } from '@/features/check-in/check-in-api';
import { useCheckInStore } from '@/features/check-in/check-in-store';
import { FeelingIcon } from '@/features/check-in/components/feeling-icon';
import {
  ALL_FEELINGS,
  BODY_FEELINGS,
  CAUTION_FEELINGS,
  MOOD_FEELINGS,
  URGENT_FEELINGS,
  type Feeling,
} from '@/features/check-in/feelings';
import { EMERGENCY_NUMBER } from '@/features/emergency/constants';
import { DIAL_STATUS_KEYS } from '@/features/emergency/dial-status';
import { useEmergencyDial } from '@/features/emergency/use-emergency-dial';
import { formatNightDate } from '@/features/heart-report/format';
import { useLanguage } from '@/hooks/use-language';
import { impactFeedback, selectionFeedback } from '@/lib/haptics';

function FeelingTile({
  feeling,
  selected,
  onToggle,
}: {
  feeling: Feeling;
  selected: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const pop = useSharedValue(1);
  const urgent = URGENT_FEELINGS.includes(feeling);

  // The character jumps a little when picked.
  useEffect(() => {
    if (!selected || reducedMotion) return;
    pop.set(
      withSequence(
        withSpring(1.18, { damping: 6, stiffness: 400 }),
        withSpring(1, { damping: 10 }),
      ),
    );
  }, [pop, selected, reducedMotion]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));

  return (
    <PressableScale
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={t(`checkIn.feelings.${feeling}`)}
      onPress={onToggle}
      containerStyle={styles.tileSlot}
      style={[styles.tile, selected && (urgent ? styles.tileUrgent : styles.tileSelected)]}>
      {selected ? (
        <View style={[styles.check, urgent && { backgroundColor: Colors.danger }]}>
          <Icon name="checkmark" size={12} color={Colors.surface} />
        </View>
      ) : null}
      <Animated.View style={iconStyle}>
        <FeelingIcon feeling={feeling} size={56} />
      </Animated.View>
      <AppText variant="label" align="center" numberOfLines={2}>
        {t(`checkIn.feelings.${feeling}`)}
      </AppText>
    </PressableScale>
  );
}

function UrgentCard() {
  const { t } = useTranslation();
  const { dial, result, isDialing } = useEmergencyDial(EMERGENCY_NUMBER);
  return (
    <Animated.View entering={FadeInDown.springify().damping(16)}>
      <Card tone="dangerSoft" style={styles.alertCard}>
        <View style={styles.row}>
          <Icon name="emergency" size={22} color={Colors.dangerStrong} />
          <AppText variant="bodyStrong" style={styles.flex}>
            {t('checkIn.urgent')}
          </AppText>
        </View>
        <Button
          variant="danger"
          icon="phone"
          label={t('sos.callEmergency', { number: EMERGENCY_NUMBER })}
          loading={isDialing}
          onPress={dial}
        />
        <Button
          variant="secondary"
          icon="emergency"
          label={t('ask.openHelp')}
          onPress={() => router.push('/sos')}
        />
        {result ? (
          <AppText color="textMuted" accessibilityLiveRegion="polite">
            {t(DIAL_STATUS_KEYS[result], { number: EMERGENCY_NUMBER })}
          </AppText>
        ) : null}
      </Card>
    </Animated.View>
  );
}

/**
 * "How do you feel today?" — mood and heart-related body feelings, saved per
 * day. Chest pain immediately offers 112 (emergencies never wait for AI);
 * other heart symptoms get a gentle "tell your doctor" note.
 */
export default function CheckInScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const today = localDay();
  const saved = useCheckInStore((state) => state.byDay[today]);
  const setLocal = useCheckInStore((state) => state.set);
  const [selected, setSelected] = useState<Feeling[]>(saved ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const urgent = selected.some((f) => URGENT_FEELINGS.includes(f));
  const caution = !urgent && selected.some((f) => CAUTION_FEELINGS.includes(f));

  const toggle = (feeling: Feeling) => {
    selectionFeedback();
    setError(false);
    setSelected((current) =>
      current.includes(feeling) ? current.filter((f) => f !== feeling) : [...current, feeling],
    );
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const save = async () => {
    if (selected.length === 0) return;
    setSaving(true);
    setError(false);
    const feelings = ALL_FEELINGS.filter((f) => selected.includes(f));
    try {
      await saveCheckIn(today, feelings);
      setLocal(today, feelings);
      impactFeedback();
      close();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const grid = (feelings: readonly Feeling[]) => (
    <View style={styles.grid}>
      {feelings.map((feeling) => (
        <FeelingTile
          key={feeling}
          feeling={feeling}
          selected={selected.includes(feeling)}
          onToggle={() => toggle(feeling)}
        />
      ))}
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <HeaderCloseButton onPress={close} /> }} />
      <Screen
        safeBottom
        footer={
          <View style={styles.footer}>
            {error ? (
              <AppText color="errorText" align="center" accessibilityLiveRegion="polite">
                {t('checkIn.error')}
              </AppText>
            ) : null}
            <Button
              large
              label={
                selected.length > 0
                  ? t('checkIn.save', { count: selected.length })
                  : t('checkIn.pick')
              }
              disabled={selected.length === 0}
              loading={saving}
              onPress={() => void save()}
            />
          </View>
        }>
        <View style={styles.intro}>
          <AppText color="textMuted" align="center">
            {t('checkIn.today', { date: formatNightDate(today, language) })}
          </AppText>
          <AppText variant="title" align="center" accessibilityRole="header">
            {t('checkIn.prompt')}
          </AppText>
          <AppText color="textMuted" align="center">
            {t('checkIn.subtitle')}
          </AppText>
        </View>

        <View style={styles.section}>
          <AppText variant="heading" accessibilityRole="header">
            {t('checkIn.mood')}
          </AppText>
          {grid(MOOD_FEELINGS)}
        </View>

        <View style={styles.section}>
          <AppText variant="heading" accessibilityRole="header">
            {t('checkIn.body')}
          </AppText>
          {grid(BODY_FEELINGS)}
        </View>

        {urgent ? <UrgentCard /> : null}
        {caution ? (
          <Animated.View entering={FadeInDown.springify().damping(16)}>
            <Card tone="surfaceMuted" style={styles.alertCard}>
              <AppText>{t('checkIn.caution')}</AppText>
            </Card>
          </Animated.View>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  intro: { gap: Spacing.xs, paddingVertical: Spacing.sm },
  section: { gap: Spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  tileSlot: { width: '31.5%' },
  tile: {
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xs,
    minHeight: 118,
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  tileSelected: {
    borderColor: Colors.primaryStrong,
    backgroundColor: Colors.primarySoft,
  },
  tileUrgent: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerSoft,
  },
  check: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertCard: { gap: Spacing.md },
  footer: { gap: Spacing.sm },
});
