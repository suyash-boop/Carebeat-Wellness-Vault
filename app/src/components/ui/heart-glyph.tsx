import { useEffect, useId } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

/**
 * A fuller, slightly anatomical heart outline (drawn on a 32 × 32 grid): broad
 * shoulders and a softly rounded point rather than the flat emoji shape.
 */
const HEART =
  'M16 28.6 C 14.9 27.8 3.1 20.6 3.1 11.5 C 3.1 6.9 6.5 3.6 10.4 3.6 C 12.9 3.6 14.9 4.9 16 7 C 17.1 4.9 19.1 3.6 21.6 3.6 C 25.5 3.6 28.9 6.9 28.9 11.5 C 28.9 20.6 17.1 27.8 16 28.6 Z';

type HeartGlyphProps = {
  size?: number;
  /** Beat with a "lub-dub" rhythm at this rate (beats per minute). */
  bpm?: number;
};

/**
 * CareBeat's heart: a glossy, three-dimensional red heart. Light comes from
 * the top left, so it has a bright shoulder, deeper red towards the point and
 * edges, and a soft highlight — no flat clip-art. Decorative.
 */
export function HeartGlyph({ size = 24, bpm }: HeartGlyphProps) {
  const reducedMotion = useReducedMotion();
  // SVG ids must be unique per document; React ids contain ":" which url(#…) dislikes.
  const id = useId().replace(/:/g, '');
  const beat = useSharedValue(1);

  useEffect(() => {
    if (!bpm || reducedMotion) return;
    const period = 60_000 / bpm;
    const out = { duration: period * 0.12, easing: Easing.out(Easing.quad) };
    const back = { duration: period * 0.12, easing: Easing.in(Easing.quad) };
    beat.set(
      withRepeat(
        withSequence(
          withTiming(1.13, out), // lub
          withTiming(1, back),
          withTiming(1.07, out), // dub
          withTiming(1, back),
          withTiming(1, { duration: period * 0.52 }), // rest
        ),
        -1,
      ),
    );
    return () => cancelAnimation(beat);
  }, [beat, bpm, reducedMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: beat.get() }] }));

  return (
    <Animated.View
      style={[{ width: size, height: size }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Defs>
          {/* Body: bright where the light lands, deep red towards the edges. */}
          <RadialGradient id={`${id}body`} cx="34%" cy="28%" rx="78%" ry="78%">
            <Stop offset="0" stopColor="#FF9A8F" />
            <Stop offset="0.38" stopColor="#EC4B4B" />
            <Stop offset="1" stopColor="#A61E2A" />
          </RadialGradient>
          {/* Rounded form: the underside and right lobe turn away from the light. */}
          <LinearGradient id={`${id}shade`} x1="0.2" y1="0.15" x2="0.85" y2="1">
            <Stop offset="0.45" stopColor="#7A1520" stopOpacity="0" />
            <Stop offset="1" stopColor="#7A1520" stopOpacity="0.45" />
          </LinearGradient>
          <RadialGradient id={`${id}gloss`} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {/* Soft contact shadow for depth. */}
        <Path d={HEART} fill="#7A1520" opacity={0.18} transform="translate(0.6 1.1)" />
        <Path d={HEART} fill={`url(#${id}body)`} />
        <Path d={HEART} fill={`url(#${id}shade)`} />
        {/* Rim light along the lower edge. */}
        <Path
          d="M6.2 17.4 C 8.9 21.6 13.3 25.1 16 26.9"
          stroke="#FFB3AB"
          strokeOpacity={0.35}
          strokeWidth={0.8}
          strokeLinecap="round"
          fill="none"
        />
        <G>
          <Ellipse
            cx={10.2}
            cy={9.4}
            rx={4.1}
            ry={2.5}
            fill={`url(#${id}gloss)`}
            transform="rotate(-32 10.2 9.4)"
          />
          <Ellipse
            cx={21.8}
            cy={8.2}
            rx={1.5}
            ry={1}
            fill="#FFFFFF"
            opacity={0.45}
            transform="rotate(-20 21.8 8.2)"
          />
        </G>
      </Svg>
    </Animated.View>
  );
}
