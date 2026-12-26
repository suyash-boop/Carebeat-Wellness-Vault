import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { PressableScale } from '@/components/motion/pressable-scale';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, Elevation, Radius, Spacing } from '@/constants/theme';
import { fetchCheckIns, localDay } from '@/features/check-in/check-in-api';
import { useCheckInStore } from '@/features/check-in/check-in-store';
import { FeelingIcon } from '@/features/check-in/components/feeling-icon';
import { URGENT_FEELINGS } from '@/features/check-in/feelings';
import { useProfileReady } from '@/features/profile/use-profile-ready';
import { useApiQuery } from '@/hooks/use-api-query';

const MAX_SHOWN = 4;

/** A friendly face that gives a little wiggle every few seconds. */
function WigglingFace() {
  const reducedMotion = useReducedMotion();
  const tilt = useSharedValue(0);
  useEffect(() => {
    if (reducedMotion) return;
    const swing = (deg: number) =>
      withTiming(deg, { duration: 140, easing: Easing.inOut(Easing.quad) });
    tilt.set(
      withRepeat(withSequence(withDelay(2_400, swing(-12)), swing(10), swing(-6), swing(0)), -1),
    );
  }, [tilt, reducedMotion]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.get()}deg` }] }));
  return (
    <Animated.View style={[styles.faceDisc, style]}>
      <FeelingIcon feeling="fine" size={40} />
    </Animated.View>
  );
}

/**
 * Home's daily check-in: a prompt until the patient answers, then today's
 * feelings. The overnight patch sees the night; this covers the day.
 */
export function CheckInCard() {
  const { t } = useTranslation();
  const today = localDay();
  const feelings = useCheckInStore((state) => state.byDay[today]);
  const merge = useCheckInStore((state) => state.merge);
  const profileReady = useProfileReady();
  const remote = useApiQuery(profileReady ? 'check-ins' : null, () => fetchCheckIns());

  // Bring in answers saved from another install or before a reinstall.
  useEffect(() => {
    if (remote.data) merge(remote.data);
  }, [remote.data, merge]);

  const open = () => router.push('/check-in');

  if (!feelings || feelings.length === 0) {
    return (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('checkIn.prompt')}
        onPress={open}
        style={[styles.prompt, Elevation]}>
        <WigglingFace />
        <View style={styles.flex}>
          <AppText variant="heading">{t('checkIn.prompt')}</AppText>
          <AppText variant="caption" color="textMuted">
            {t('checkIn.promptHint')}
          </AppText>
        </View>
        <Icon name="chevronRight" size={22} color={Colors.primaryStrong} />
      </PressableScale>
    );
  }

  const urgent = feelings.some((f) => URGENT_FEELINGS.includes(f));
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t('checkIn.editA11y')}
      onPress={open}
      style={[styles.logged, Elevation]}>
      <View style={styles.header}>
        <AppText variant="heading" style={styles.flex}>
          {t('checkIn.todayTitle')}
        </AppText>
        <AppText variant="label" style={styles.edit}>
          {t('checkIn.edit')}
        </AppText>
        <Icon name="chevronRight" size={18} color={Colors.primaryStrong} />
      </View>
      <View style={styles.feelings}>
        {feelings.slice(0, MAX_SHOWN).map((feeling, index) => (
          <Animated.View key={feeling} entering={FadeIn.delay(index * 80)} style={styles.feeling}>
            <FeelingIcon feeling={feeling} size={48} />
            <AppText variant="label" align="center" numberOfLines={2}>
              {t(`checkIn.feelings.${feeling}`)}
            </AppText>
          </Animated.View>
        ))}
        {feelings.length > MAX_SHOWN ? (
          <View style={[styles.feeling, styles.more]}>
            <AppText variant="heading" color="textMuted">
              +{feelings.length - MAX_SHOWN}
            </AppText>
          </View>
        ) : null}
      </View>
      {urgent ? (
        <AppText variant="caption" color="errorText">
          {t('checkIn.urgentReminder')}
        </AppText>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
  },
  faceDisc: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logged: {
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  edit: {
    color: Colors.primaryStrong,
  },
  feelings: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  feeling: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
  },
  more: {
    justifyContent: 'center',
    maxWidth: 56,
  },
});
