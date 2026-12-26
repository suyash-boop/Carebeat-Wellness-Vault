import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { PressableScale } from '@/components/motion/pressable-scale';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, Elevation, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useVoiceAssistantContext } from '@/features/assistant/voice-assistant-context';
import { CarePatchIllustration } from '@/features/home/components/carepatch-illustration';

const CARD_SHARE = 0.84;
const RING_MS = 2_400;

function Ring({ progress }: { progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - progress.get()),
    transform: [{ scale: 0.7 + progress.get() * 0.75 }],
  }));
  return <Animated.View style={[styles.ring, style]} />;
}

/** A microphone with rings rippling outwards, inviting the patient to talk. */
function VoiceIllustration() {
  const reducedMotion = useReducedMotion();
  const first = useSharedValue(0);
  const second = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    const ripple = withRepeat(
      withTiming(1, { duration: RING_MS, easing: Easing.out(Easing.quad) }),
      -1,
    );
    first.set(ripple);
    second.set(
      withDelay(
        RING_MS / 2,
        withRepeat(withTiming(1, { duration: RING_MS, easing: Easing.out(Easing.quad) }), -1),
      ),
    );
  }, [first, second, reducedMotion]);

  return (
    <View style={styles.voiceArt} accessibilityElementsHidden importantForAccessibility="no">
      <Ring progress={first} />
      <Ring progress={second} />
      <View style={styles.micDisc}>
        <Icon name="mic" size={34} color={Colors.primaryStrong} />
      </View>
    </View>
  );
}

/** Swipeable cards in the style of a device shelf: CarePatch first, then the voice assistant. */
export function DeviceCarousel({ name }: { name: string | undefined }) {
  const { t } = useTranslation();
  const { tapMic } = useVoiceAssistantContext();
  const { width } = useWindowDimensions();
  const cardWidth = Math.round(Math.min(width - Spacing.lg * 2, MaxContentWidth) * CARD_SHARE);
  const snap = cardWidth + Spacing.md;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={snap}
      decelerationRate="fast"
      style={styles.scroller}
      contentContainerStyle={styles.track}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('home.devices.carepatchA11y')}
        onPress={() => router.push('/report')}
        containerStyle={{ width: cardWidth }}
        style={[styles.card, Elevation]}>
        <CarePatchIllustration size={118} />
        <View style={styles.cardText}>
          <AppText variant="heading" numberOfLines={2}>
            {name ? t('home.devices.carepatchNamed', { name }) : t('home.devices.carepatch')}
          </AppText>
          <View style={styles.statusRow}>
            <View style={styles.statusDot} />
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {t('home.devices.synced')}
            </AppText>
          </View>
          <AppText variant="caption" color="textMuted">
            {t('home.devices.carepatchDetail')}
          </AppText>
        </View>
      </PressableScale>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('assistant.open')}
        onPress={tapMic}
        containerStyle={{ width: cardWidth }}
        style={[styles.card, Elevation]}>
        <VoiceIllustration />
        <View style={styles.cardText}>
          <AppText variant="heading">{t('home.devices.voiceTitle')}</AppText>
          <AppText variant="caption" color="textMuted">
            {t('home.devices.voiceDetail')}
          </AppText>
          <View style={styles.languages}>
            <View style={styles.languageChip}>
              <AppText variant="label">हिंदी</AppText>
            </View>
            <View style={styles.languageChip}>
              <AppText variant="label">English</AppText>
            </View>
          </View>
        </View>
      </PressableScale>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Bleed to the screen edges so cards slide in from beyond the padding.
  scroller: {
    marginHorizontal: -Spacing.lg,
    overflow: 'visible',
  },
  track: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
    // Both cards take the height of the taller one.
    alignItems: 'stretch',
  },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 150,
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
  },
  cardText: {
    flex: 1,
    gap: Spacing.xs,
    alignItems: 'flex-start',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.limeStrong,
  },
  voiceArt: {
    width: 118,
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.primaryStrong,
  },
  micDisc: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  languages: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  languageChip: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 2,
  },
});
