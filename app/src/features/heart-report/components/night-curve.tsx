import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { Colors } from '@/constants/theme';

type Point = { x: number; y: number };

/** Smooth curve through points (Catmull–Rom converted to cubic Béziers). */
function smoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  let d = `M ${points[0]!.x} ${points[0]!.y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

/** Splits the series at gaps (lost signal) so the line never bridges missing data. */
function runs(series: (number | null)[]): { index: number; value: number }[][] {
  const out: { index: number; value: number }[][] = [];
  let current: { index: number; value: number }[] = [];
  series.forEach((value, index) => {
    if (value === null) {
      if (current.length > 0) out.push(current);
      current = [];
    } else current.push({ index, value });
  });
  if (current.length > 0) out.push(current);
  return out;
}

/**
 * One night's heart rate (5-minute averages) as a soft area chart, drawn
 * left to right. Exact lows and highs are shown alongside, not on the curve.
 */
export function NightCurve({
  series,
  height = 120,
  replayKey,
}: {
  series: (number | null)[];
  height?: number;
  /** Changing this replays the draw-in animation (e.g. a different night). */
  replayKey?: string;
}) {
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const reveal = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) return;
    reveal.set(0);
    reveal.set(
      withDelay(150, withTiming(1, { duration: 1_200, easing: Easing.out(Easing.cubic) })),
    );
  }, [reveal, replayKey, reducedMotion]);

  // A white sheet slides off to the right, uncovering the curve.
  const coverStyle = useAnimatedStyle(() => ({ width: `${(1 - reveal.get()) * 100}%` }));

  const values = series.filter((v): v is number => v !== null);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = 10;
  const top = 14;
  const bottom = height - 6;
  const x = (index: number) => pad + (index / Math.max(1, series.length - 1)) * (width - pad * 2);
  const y = (value: number) => bottom - ((value - low + 3) / (high - low + 6)) * (bottom - top);

  const segments = runs(series).map((run) =>
    run.map(({ index, value }) => ({ x: x(index), y: y(value) })),
  );

  return (
    <View style={{ height }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && values.length > 1 ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="nightFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={Colors.primaryStrong} stopOpacity="0.32" />
              <Stop offset="1" stopColor={Colors.primaryStrong} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {segments.map((points, i) => {
            const line = smoothPath(points);
            const area = `${line} L ${points[points.length - 1]!.x} ${bottom} L ${points[0]!.x} ${bottom} Z`;
            return (
              <G key={i}>
                <Path d={area} fill="url(#nightFill)" />
                <Path
                  d={line}
                  stroke={Colors.primaryStrong}
                  strokeWidth={2.5}
                  fill="none"
                  strokeLinecap="round"
                />
              </G>
            );
          })}
        </Svg>
      ) : null}
      <Animated.View style={[styles.cover, coverStyle]} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.surface,
  },
});
