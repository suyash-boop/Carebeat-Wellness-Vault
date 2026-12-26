import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Colors, Radius } from '@/constants/theme';
import { weekdayInitial } from '@/features/heart-report/format';
import type { NightSummary } from '@/features/heart-report/heart-report-api';
import { useLanguage } from '@/hooks/use-language';

const STAGGER_MS = 45;
const LABEL_HEIGHT = 18;
/** Bars never shrink below this share, so a calm night still reads as a bar. */
const MIN_SHARE = 0.18;

function NightColumn({
  night,
  index,
  share,
  height,
  label,
  showValue,
  selected,
  latest,
  onPress,
}: {
  night: NightSummary;
  index: number;
  share: number;
  height: number;
  label: string;
  showValue: boolean;
  selected: boolean;
  latest: boolean;
  onPress?: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const grow = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (reducedMotion) return;
    grow.set(0);
    grow.set(withDelay(200 + index * STAGGER_MS, withSpring(1, { damping: 14, stiffness: 130 })));
  }, [grow, index, share, reducedMotion]);

  const barHeight = (MIN_SHARE + (1 - MIN_SHARE) * share) * (height - LABEL_HEIGHT);
  const barStyle = useAnimatedStyle(() => ({ height: barHeight * grow.get() }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: grow.get() }));
  const strong = selected || latest;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}: ${night.avgHr} bpm`}
      disabled={!onPress}
      onPress={onPress}
      style={styles.column}>
      <View style={[styles.plot, { height }]}>
        {showValue ? (
          <Animated.View style={labelStyle}>
            <AppText variant="label" color={strong ? 'text' : 'textMuted'}>
              {night.avgHr}
            </AppText>
          </Animated.View>
        ) : null}
        {night.eventCount > 0 ? <View style={styles.flag} /> : null}
        <Animated.View
          style={[
            styles.bar,
            {
              backgroundColor: selected
                ? Colors.primaryStrong
                : latest
                  ? '#F0938B'
                  : Colors.primary,
            },
            barStyle,
          ]}
        />
      </View>
      <AppText variant="label" color={strong ? 'text' : 'textMuted'} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

/**
 * One bar per night, oldest to newest, its height the night's average heart
 * rate (scaled to the period so differences show). A small dot marks nights
 * with flagged moments.
 */
export function NightsChart({
  nights,
  height = 120,
  selectedId,
  onSelect,
}: {
  nights: NightSummary[];
  height?: number;
  selectedId?: string;
  onSelect?: (night: NightSummary) => void;
}) {
  const language = useLanguage();
  const ordered = [...nights].reverse();
  const averages = ordered.map((n) => n.avgHr);
  const floor = Math.min(...averages) - 3;
  const span = Math.max(1, Math.max(...averages) - floor);
  const dense = ordered.length > 8;

  return (
    <View style={styles.row}>
      {ordered.map((night, index) => (
        <NightColumn
          key={night.id}
          night={night}
          index={index}
          share={(night.avgHr - floor) / span}
          height={height}
          showValue={!dense}
          selected={night.id === selectedId}
          latest={index === ordered.length - 1}
          onPress={onSelect ? () => onSelect(night) : undefined}
          label={
            dense
              ? (ordered.length - 1 - index) % 2 === 0
                ? String(Number(night.nightOf.slice(8)))
                : ''
              : weekdayInitial(night.nightOf, language)
          }
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  plot: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
  },
  bar: {
    width: '70%',
    maxWidth: 22,
    borderRadius: Radius.sm,
  },
  flag: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.peachStrong,
  },
});
