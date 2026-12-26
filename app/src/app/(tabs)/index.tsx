import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { Screen } from '@/components/ui/screen';
import { Colors } from '@/constants/theme';
import { CheckInCard } from '@/features/check-in/components/check-in-card';
import { HeartReportCard } from '@/features/heart-report/components/heart-report-card';
import { DeviceCarousel } from '@/features/home/components/device-carousel';
import { HomeHeader } from '@/features/home/components/home-header';
import { MedicineArcCard } from '@/features/home/components/medicine-arc-card';
import { useProfileStore } from '@/features/profile/profile-store';

/** Sections rise into place one after another. */
function Reveal({ order, children }: { order: number; children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  return (
    <Animated.View
      entering={
        reducedMotion
          ? undefined
          : FadeInDown.delay(120 + order * 130)
              .springify()
              .damping(18)
      }>
      {children}
    </Animated.View>
  );
}

/**
 * Home: a glanceable dashboard. Last night's CarePatch heart report first,
 * then how the patient feels today, today's medicine schedule, and devices
 * (CarePatch, voice). The voice assistant lives in the tab bar and Get Help in
 * the header, so neither is repeated here.
 */
export default function HomeScreen() {
  const name = useProfileStore((state) => state.basics?.preferredName);

  return (
    <View style={styles.root}>
      <HomeHeader name={name} />
      <Screen>
        <Reveal order={0}>
          <HeartReportCard />
        </Reveal>
        <Reveal order={1}>
          <CheckInCard />
        </Reveal>
        <Reveal order={2}>
          <MedicineArcCard />
        </Reveal>
        <Reveal order={3}>
          <DeviceCarousel name={name} />
        </Reveal>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
