import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Colors, Radius } from '@/constants/theme';
import type { ReportRange } from '@/features/heart-report/heart-report-api';
import { selectionFeedback } from '@/lib/haptics';

const RANGES = [
  { value: 'night', labelKey: 'heartReport.range.night' },
  { value: 'week', labelKey: 'heartReport.range.week' },
  { value: 'fortnight', labelKey: 'heartReport.range.fortnight' },
] as const satisfies readonly { value: ReportRange; labelKey: string }[];
const PADDING = 4;

/** Last night / Week / 15 days, with a pill that slides to the choice. */
export function RangeSwitch({
  value,
  onChange,
}: {
  value: ReportRange;
  onChange: (range: ReportRange) => void;
}) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = RANGES.findIndex((range) => range.value === value);
  const segment = width > 0 ? (width - PADDING * 2) / RANGES.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    const target = index * segment;
    x.set(
      reducedMotion || segment === 0 ? target : withSpring(target, { damping: 18, stiffness: 240 }),
    );
  }, [x, index, segment, reducedMotion]);

  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View
      role="tablist"
      style={styles.track}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {segment > 0 ? <Animated.View style={[styles.pill, { width: segment }, pillStyle]} /> : null}
      {RANGES.map((range) => {
        const selected = range.value === value;
        return (
          <Pressable
            key={range.value}
            role="tab"
            aria-selected={selected}
            accessibilityLabel={t(range.labelKey)}
            onPress={() => {
              if (selected) return;
              selectionFeedback();
              onChange(range.value);
            }}
            hitSlop={4}
            style={styles.segment}>
            <AppText variant="label" color={selected ? 'text' : 'textMuted'} numberOfLines={1}>
              {t(range.labelKey)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: PADDING,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceMuted,
  },
  pill: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    shadowColor: '#17181C',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
