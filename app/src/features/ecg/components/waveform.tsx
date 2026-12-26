import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';

import { Colors, Radius } from '@/constants/theme';

type Highlight = {
  startSeconds: number;
  endSeconds: number;
  /** "flag" shades a flagged stretch; "lost" greys out a stretch with no contact. */
  tone?: 'flag' | 'lost';
};

type WaveformProps = {
  /** Microvolts. */
  samples: number[];
  sampleRateHz: number;
  startSeconds: number;
  height?: number;
  /** Time ranges to shade, e.g. flagged segments or lost contact. */
  highlights?: Highlight[];
  /** Times (s) to point at from above, e.g. early beats. */
  markers?: number[];
  accessibilityLabel: string;
};

const MAJOR_SECONDS = 0.2; // large box on standard ECG paper
const MINOR_SECONDS = 0.04; // small box
const MAJOR_MICROVOLTS = 500; // 0.5 mV
const MIN_MINOR_SPACING_PX = 5;
const MARKER_SIZE = 6;

/**
 * ECG trace on paper-style grid. Downsamples to one min/max pair per pixel
 * column so peaks (R waves) are never lost, whatever the width.
 */
export function Waveform({
  samples,
  sampleRateHz,
  startSeconds,
  height = 200,
  highlights = [],
  markers = [],
  accessibilityLabel,
}: WaveformProps) {
  const [width, setWidth] = useState(0);
  const durationSeconds = samples.length / sampleRateHz;

  const minValue = Math.min(-600, ...samples);
  const maxValue = Math.max(1200, ...samples);
  const padding = (maxValue - minValue) * 0.1;
  const low = minValue - padding;
  const high = maxValue + padding;
  const y = (microvolts: number) => height - ((microvolts - low) / (high - low)) * height;
  const x = (seconds: number) => ((seconds - startSeconds) / durationSeconds) * width;

  let path = '';
  if (width > 0 && samples.length > 0) {
    const columns = Math.max(1, Math.floor(width));
    const perColumn = samples.length / columns;
    for (let column = 0; column < columns; column++) {
      const from = Math.floor(column * perColumn);
      const to = Math.max(from + 1, Math.floor((column + 1) * perColumn));
      let min = Infinity;
      let max = -Infinity;
      for (let i = from; i < to && i < samples.length; i++) {
        const value = samples[i]!;
        if (value < min) min = value;
        if (value > max) max = value;
      }
      const px = column.toFixed(1);
      path += `${column === 0 ? 'M' : 'L'}${px},${y(max).toFixed(1)}L${px},${y(min).toFixed(1)}`;
    }
  }

  const timeLines = (step: number) => {
    const lines: number[] = [];
    for (
      let t = Math.ceil(startSeconds / step) * step;
      t < startSeconds + durationSeconds;
      t += step
    )
      lines.push(x(t));
    return lines;
  };
  const major = timeLines(MAJOR_SECONDS);
  const showMinor = width > 0 && (MINOR_SECONDS / durationSeconds) * width >= MIN_MINOR_SPACING_PX;
  const minor = showMinor ? timeLines(MINOR_SECONDS) : [];
  const horizontal: number[] = [];
  for (
    let v = Math.ceil(low / MAJOR_MICROVOLTS) * MAJOR_MICROVOLTS;
    v < high;
    v += MAJOR_MICROVOLTS
  )
    horizontal.push(y(v));

  return (
    <View
      style={[styles.frame, { height }]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {highlights.map((highlight, index) => {
            const left = Math.max(0, x(highlight.startSeconds));
            const right = Math.min(width, x(highlight.endSeconds));
            return right > left ? (
              <Rect
                key={index}
                x={left}
                y={0}
                width={right - left}
                height={height}
                fill={highlight.tone === 'lost' ? Colors.surfaceMuted : Colors.peachSoft}
              />
            ) : null;
          })}
          {minor.map((px, index) => (
            <Line
              key={`m${index}`}
              x1={px}
              x2={px}
              y1={0}
              y2={height}
              stroke={Colors.primarySoft}
              strokeWidth={0.5}
            />
          ))}
          {major.map((px, index) => (
            <Line
              key={`v${index}`}
              x1={px}
              x2={px}
              y1={0}
              y2={height}
              stroke={Colors.primary}
              strokeWidth={0.8}
            />
          ))}
          {horizontal.map((py, index) => (
            <Line
              key={`h${index}`}
              x1={0}
              x2={width}
              y1={py}
              y2={py}
              stroke={Colors.primary}
              strokeWidth={0.8}
            />
          ))}
          <Path
            d={path}
            stroke={Colors.text}
            strokeWidth={1.4}
            fill="none"
            strokeLinejoin="round"
          />
          {markers.map((seconds) => {
            const px = x(seconds);
            return (
              <Path
                key={seconds}
                d={`M${px - MARKER_SIZE},3L${px + MARKER_SIZE},3L${px},${3 + MARKER_SIZE * 1.4}Z`}
                fill={Colors.peachStrong}
              />
            );
          })}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    borderRadius: Radius.md,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
