import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius } from '@/constants/theme';
import type { VoicePhase } from '@/features/assistant/use-voice-assistant';
import { useVoiceAssistantContext } from '@/features/assistant/voice-assistant-context';
import { impactFeedback } from '@/lib/haptics';

export const VOICE_BUTTON_SIZE = 64;
/** Room around the disc for the glow and ripples. */
export const VOICE_BUTTON_BOX = 88;

const GRADIENT = { from: '#FF9F96', to: '#DE564C' };
const SPINNER_RADIUS = VOICE_BUTTON_SIZE / 2 + 6;
const SPINNER_CIRCUMFERENCE = 2 * Math.PI * SPINNER_RADIUS;

/** A ring that expands from the disc and fades: a breath when idle, a ripple when listening. */
function Ripple({
  progress,
  strength,
}: {
  progress: SharedValue<number>;
  strength: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: (1 - progress.get()) * 0.55 * strength.get(),
    transform: [{ scale: 1 + progress.get() * (0.35 + 0.35 * strength.get()) }],
  }));
  return <Animated.View style={[styles.ripple, style]} />;
}

/** Four bars dancing like a sound wave while CareBeat speaks. */
function Equalizer() {
  const bars = [useSharedValue(0.4), useSharedValue(0.8), useSharedValue(0.5), useSharedValue(0.9)];
  const durations = [360, 280, 420, 320];

  useEffect(() => {
    bars.forEach((bar, index) => {
      bar.set(
        withRepeat(
          withTiming(index % 2 === 0 ? 1 : 0.25, {
            duration: durations[index],
            easing: Easing.inOut(Easing.quad),
          }),
          -1,
          true,
        ),
      );
    });
    return () => bars.forEach((bar) => cancelAnimation(bar));
    // The shared values are stable for the component's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.equalizer}>
      {bars.map((bar, index) => (
        <EqualizerBar key={index} value={bar} />
      ))}
    </View>
  );
}

function EqualizerBar({ value }: { value: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ height: 6 + value.get() * 20 }));
  return <Animated.View style={[styles.equalizerBar, style]} />;
}

/** An arc circling the disc while speech is transcribed or the answer is prepared. */
function Spinner() {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.linear }), -1));
    return () => cancelAnimation(turn);
  }, [turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 360}deg` }] }));
  const box = (SPINNER_RADIUS + 3) * 2;
  return (
    <Animated.View
      style={[styles.spinner, { width: box, height: box }, style]}
      pointerEvents="none">
      <Svg width={box} height={box}>
        <Circle
          cx={box / 2}
          cy={box / 2}
          r={SPINNER_RADIUS}
          stroke={Colors.primaryStrong}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={[SPINNER_CIRCUMFERENCE * 0.28, SPINNER_CIRCUMFERENCE]}
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

function labelKey(active: boolean, phase: VoicePhase) {
  if (!active) return 'tabs.ask';
  if (phase === 'listening') return 'assistant.short.listening';
  if (phase === 'speaking') return 'assistant.short.speaking';
  return 'assistant.short.thinking';
}

function a11yKey(active: boolean, phase: VoicePhase) {
  if (!active) return 'assistant.open';
  if (phase === 'listening') return 'assistant.stopAndSend';
  if (phase === 'speaking') return 'assistant.interrupt';
  return 'assistant.thinking';
}

/**
 * The voice assistant's only control: a raised, glowing button in the middle
 * of the tab bar. Its animation says what CareBeat is doing — breathing when
 * idle, rippling with the patient's voice, spinning while it thinks, and a
 * sound wave while it speaks.
 */
export function VoiceMicButton() {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const { open, phase, level, tapMic } = useVoiceAssistantContext();
  const active = open && phase !== 'idle';
  const busy = phase === 'transcribing' || phase === 'thinking';
  const listening = active && phase === 'listening';
  const speaking = active && phase === 'speaking';

  const first = useSharedValue(0);
  const second = useSharedValue(0);
  const strength = useSharedValue(0.6);
  const press = useSharedValue(1);
  const pulse = useSharedValue(1);

  // Idle breathes slowly; listening ripples quickly. Nothing moves with reduced motion.
  useEffect(() => {
    cancelAnimation(first);
    cancelAnimation(second);
    first.set(0);
    second.set(0);
    if (reducedMotion || busy) return;
    const duration = listening ? 1_100 : 2_400;
    const ripple = () =>
      withRepeat(withTiming(1, { duration, easing: Easing.out(Easing.quad) }), -1);
    first.set(ripple());
    if (listening || speaking) second.set(withDelay(duration / 2, ripple()));
  }, [first, second, listening, speaking, busy, reducedMotion]);

  // While listening, the ripples and the disc swell with the patient's voice.
  useEffect(() => {
    strength.set(withTiming(listening ? 0.5 + level * 0.8 : 0.6, { duration: 120 }));
    pulse.set(withSpring(listening ? 1 + level * 0.1 : 1, { damping: 12, stiffness: 180 }));
  }, [strength, pulse, listening, level]);

  const discStyle = useAnimatedStyle(() => ({
    transform: [{ scale: press.get() * pulse.get() }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(a11yKey(active, phase))}
      accessibilityState={{ busy }}
      disabled={busy}
      onPress={() => {
        impactFeedback();
        tapMic();
      }}
      onPressIn={() => press.set(withSpring(0.9, { damping: 15, stiffness: 300 }))}
      onPressOut={() => press.set(withSpring(1, { damping: 10, stiffness: 220 }))}
      style={styles.item}>
      <View style={styles.box}>
        <Ripple progress={first} strength={strength} />
        <Ripple progress={second} strength={strength} />
        {busy && !reducedMotion ? <Spinner /> : null}
        <Animated.View style={[styles.disc, styles.glow, discStyle]}>
          <Svg width={VOICE_BUTTON_SIZE} height={VOICE_BUTTON_SIZE} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="voiceDisc" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={GRADIENT.from} />
                <Stop offset="1" stopColor={GRADIENT.to} />
              </LinearGradient>
              <LinearGradient id="voiceGloss" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.45" />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            {/* White rim, then the gradient face. */}
            <Circle
              cx={VOICE_BUTTON_SIZE / 2}
              cy={VOICE_BUTTON_SIZE / 2}
              r={VOICE_BUTTON_SIZE / 2}
              fill={Colors.surface}
            />
            <Circle
              cx={VOICE_BUTTON_SIZE / 2}
              cy={VOICE_BUTTON_SIZE / 2}
              r={VOICE_BUTTON_SIZE / 2 - 3}
              fill="url(#voiceDisc)"
            />
            {/* Soft highlight on the upper half for a glossy, 3D feel. */}
            <Circle
              cx={VOICE_BUTTON_SIZE / 2}
              cy={VOICE_BUTTON_SIZE / 2 - 9}
              r={VOICE_BUTTON_SIZE / 2 - 10}
              fill="url(#voiceGloss)"
            />
          </Svg>
          {speaking && !reducedMotion ? (
            <Equalizer />
          ) : (
            <Icon
              name={listening ? 'stop' : speaking ? 'speaker' : 'mic'}
              size={30}
              color="#FFFFFF"
            />
          )}
        </Animated.View>
      </View>
      <AppText variant="label" color={active ? 'text' : 'textMuted'} numberOfLines={1}>
        {t(labelKey(active, phase))}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    // Lines the label up with the other tabs' labels.
    paddingBottom: 4,
  },
  box: {
    width: VOICE_BUTTON_BOX,
    height: VOICE_BUTTON_BOX,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
    width: VOICE_BUTTON_SIZE,
    height: VOICE_BUTTON_SIZE,
    borderRadius: Radius.pill,
    backgroundColor: '#F59A91',
  },
  spinner: {
    position: 'absolute',
  },
  disc: {
    width: VOICE_BUTTON_SIZE,
    height: VOICE_BUTTON_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: Platform.select({
    web: { boxShadow: '0 10px 24px rgba(212, 83, 75, 0.38)' },
    default: {
      shadowColor: Colors.primaryStrong,
      shadowOpacity: 0.38,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
      elevation: 10,
    },
  }) as object,
  equalizer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 28,
  },
  equalizerBar: {
    width: 4,
    borderRadius: Radius.pill,
    backgroundColor: '#FFFFFF',
  },
});
