import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const FLOAT_MS = 2_600;

/**
 * Concept render of CarePatch drawn in SVG: a soft adhesive base, a raised
 * electronics module with a glossy highlight and an ECG trace, and a shadow
 * that breathes as the patch floats. Illustrative only.
 */
export function CarePatchIllustration({ size = 132 }: { size?: number }) {
  const reducedMotion = useReducedMotion();
  const float = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    float.set(
      withRepeat(withTiming(1, { duration: FLOAT_MS, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [float, reducedMotion]);

  const patchStyle = useAnimatedStyle(() => {
    const t = float.get();
    return {
      transform: [
        { perspective: 600 },
        { translateY: -7 * t },
        { rotateX: `${14 - 4 * t}deg` },
        { rotateY: `${-16 + 8 * t}deg` },
        { rotateZ: `${-8 + 3 * t}deg` },
      ],
    };
  });
  const shadowStyle = useAnimatedStyle(() => {
    const t = float.get();
    return { opacity: 0.55 - 0.2 * t, transform: [{ scaleX: 1 - 0.12 * t }] };
  });

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no">
      <Animated.View style={[StyleSheet.absoluteFill, shadowStyle]}>
        <Svg width={size} height={size} viewBox="0 0 132 132">
          <Defs>
            <RadialGradient id="shadow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#D4534B" stopOpacity="0.35" />
              <Stop offset="1" stopColor="#D4534B" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx="66" cy="116" rx="46" ry="8" fill="url(#shadow)" />
        </Svg>
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, patchStyle]}>
        <Svg width={size} height={size} viewBox="0 0 132 132">
          <Defs>
            <LinearGradient id="base" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="1" stopColor="#FFE4E0" />
            </LinearGradient>
            <LinearGradient id="edge" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFD2CC" />
              <Stop offset="1" stopColor="#F2B0A8" />
            </LinearGradient>
            <LinearGradient id="module" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#F0938B" />
              <Stop offset="1" stopColor="#C9473F" />
            </LinearGradient>
            <LinearGradient id="moduleSide" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#AE3A33" />
              <Stop offset="1" stopColor="#93302A" />
            </LinearGradient>
            <LinearGradient id="gloss" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* Adhesive base: a side wall under the face gives it thickness. */}
          <Rect x="14" y="40" width="104" height="56" rx="28" fill="url(#edge)" />
          <Rect x="14" y="35" width="104" height="56" rx="28" fill="url(#base)" />
          <Rect
            x="14.5"
            y="35.5"
            width="103"
            height="55"
            rx="27.5"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.9"
          />

          {/* Electrodes at each end. */}
          <Circle cx="34" cy="63" r="9" fill="#FFF1EF" stroke="#F6CDC7" strokeWidth="2" />
          <Circle cx="34" cy="63" r="3.5" fill="#F2B0A8" />
          <Circle cx="98" cy="63" r="9" fill="#FFF1EF" stroke="#F6CDC7" strokeWidth="2" />
          <Circle cx="98" cy="63" r="3.5" fill="#F2B0A8" />

          {/* Raised electronics module. */}
          <Rect x="47" y="47" width="38" height="34" rx="11" fill="url(#moduleSide)" />
          <Rect x="47" y="43" width="38" height="34" rx="11" fill="url(#module)" />
          <Path
            d="M52 61 h7 l3 -6 l4 12 l3 -9 l2 3 h10"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Rect x="50" y="45.5" width="32" height="12" rx="6" fill="url(#gloss)" />
          <Circle cx="79" cy="50" r="1.8" fill="#C9F27A" />
        </Svg>
      </Animated.View>
    </View>
  );
}
