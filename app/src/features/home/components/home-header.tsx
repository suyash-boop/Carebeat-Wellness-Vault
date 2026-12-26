import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/motion/pressable-scale';
import { AppText } from '@/components/ui/app-text';
import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { GetHelpButton } from '@/features/emergency/components/get-help-button';

function greetingKeyFor(hour: number) {
  if (hour < 12) return 'home.greetingMorning';
  if (hour < 17) return 'home.greetingAfternoon';
  return 'home.greetingEvening';
}

/** Avatar and greeting on the left, the always-present Get Help on the right. */
export function HomeHeader({ name }: { name: string | undefined }) {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const initial = name?.trim().charAt(0).toUpperCase() ?? '';

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeInDown.duration(500)}
      style={[styles.container, { paddingTop: top + Spacing.md }]}>
      <View style={styles.inner}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('home.openProfile')}
          onPress={() => router.navigate('/profile')}
          style={styles.identity}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <AppText variant="heading" style={styles.avatarText}>
                {initial}
              </AppText>
            </View>
          </View>
          <View style={styles.greeting}>
            <AppText variant="caption" color="textMuted">
              {t(greetingKeyFor(new Date().getHours()))}
            </AppText>
            <AppText variant="title" numberOfLines={1}>
              {name ?? 'CareBeat'}
            </AppText>
          </View>
        </PressableScale>
        <GetHelpButton />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flexShrink: 1,
  },
  avatarRing: {
    padding: 3,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.primaryStrong,
  },
  greeting: {
    flexShrink: 1,
  },
});
