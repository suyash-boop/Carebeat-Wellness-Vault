import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInUp,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { PressableScale } from '@/components/motion/pressable-scale';
import { AppText } from '@/components/ui/app-text';
import { Colors, Elevation, Radius, Spacing } from '@/constants/theme';
import { formatClockTime } from '@/features/profile/format';
import { useProfileStore } from '@/features/profile/profile-store';
import { MEDICINE_SLOTS, type Medicine, type MedicineSlot } from '@/features/profile/schema';
import { useCountUp } from '@/hooks/use-count-up';
import { useLanguage } from '@/hooks/use-language';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// The arc is the waking day, 6 am on the left to midnight on the right.
const DAY_START_MIN = 6 * 60;
const DAY_END_MIN = 24 * 60;
const CX = 150;
const CY = 150;
const R = 120;
const STROKE = 22;
const ARC_LENGTH = Math.PI * R;
/** Each dose is drawn as a short arc either side of its time. */
const DOSE_HALF_WIDTH_MIN = 32;

const ARC_COLORS = {
  track: '#FDEBE8',
  elapsed: Colors.primary,
  dose: '#F0938B',
  pastDose: '#F8C9C3',
  nextDose: Colors.primaryStrong,
};

type Dose = { slot: MedicineSlot; time: string; minutes: number; medicines: Medicine[] };

const toMinutes = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const dayFraction = (minutes: number) =>
  Math.min(1, Math.max(0, (minutes - DAY_START_MIN) / (DAY_END_MIN - DAY_START_MIN)));

function point(fraction: number) {
  'worklet';
  const angle = Math.PI * (1 - fraction);
  return { x: CX + R * Math.cos(angle), y: CY - R * Math.sin(angle) };
}

function arcPath(from: number, to: number) {
  const a = point(from);
  const b = point(to);
  return `M ${a.x} ${a.y} A ${R} ${R} 0 0 1 ${b.x} ${b.y}`;
}

function DoseSegment({
  dose,
  index,
  reveal,
  color,
}: {
  dose: Dose;
  index: number;
  reveal: SharedValue<number>;
  color: string;
}) {
  const animatedProps = useAnimatedProps(() => {
    // Segments pop in one after another as `reveal` runs from 0 to the dose count.
    const t = Math.min(1, Math.max(0, reveal.get() - index));
    return { opacity: t, strokeWidth: STROKE * (0.4 + 0.6 * t) };
  });
  return (
    <AnimatedPath
      d={arcPath(
        dayFraction(dose.minutes - DOSE_HALF_WIDTH_MIN),
        dayFraction(dose.minutes + DOSE_HALF_WIDTH_MIN),
      )}
      stroke={color}
      strokeLinecap="round"
      fill="none"
      animatedProps={animatedProps}
    />
  );
}

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/**
 * Today's medicine schedule as an arc over the day. It shows when doses are
 * due, never whether they were taken: CareBeat does not track that.
 */
export function MedicineArcCard() {
  const { t } = useTranslation();
  const language = useLanguage();
  const reducedMotion = useReducedMotion();
  const medicines = useProfileStore((state) => state.medicines);
  const now = useNow();

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const doses: Dose[] = MEDICINE_SLOTS.map(({ id, time }) => ({
    slot: id,
    time,
    minutes: toMinutes(time),
    medicines: medicines.filter((medicine) => medicine.slots.includes(id)),
  })).filter((dose) => dose.medicines.length > 0);
  const doseCount = doses.reduce((sum, dose) => sum + dose.medicines.length, 0);
  const next = doses.find((dose) => dose.minutes > nowMinutes) ?? null;
  const nowFraction = dayFraction(nowMinutes);

  const draw = useSharedValue(0);
  const reveal = useSharedValue(0);
  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    draw.set(reducedMotion ? 1 : withDelay(250, withTiming(1, { duration: 1_100, easing: ease })));
    reveal.set(
      reducedMotion
        ? doses.length
        : withDelay(700, withTiming(doses.length, { duration: 260 * doses.length + 200 })),
    );
  }, [draw, reveal, reducedMotion, doses.length]);

  const elapsedProps = useAnimatedProps(() => ({
    strokeDashoffset: ARC_LENGTH * (1 - nowFraction * draw.get()),
  }));
  const nowDotProps = useAnimatedProps(() => {
    const p = point(nowFraction * draw.get());
    return { cx: p.x, cy: p.y, opacity: draw.get() > 0.02 ? 1 : 0 };
  });

  const shownCount = useCountUp(doseCount, 900, 300);
  const minutesLeft = next ? next.minutes - nowMinutes : 0;
  const countdown =
    minutesLeft >= 60
      ? t('home.meds.hoursMinutes', { h: Math.floor(minutesLeft / 60), m: minutesLeft % 60 })
      : t('home.meds.minutes', { m: minutesLeft });

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t('home.meds.a11y')}
      onPress={() => router.navigate('/care')}
      style={[styles.card, Elevation]}>
      <View style={styles.header}>
        <View>
          <AppText variant="caption" color="textMuted">
            {t('home.meds.today')}
          </AppText>
          <AppText variant="title">{t('home.meds.title')}</AppText>
        </View>
        <View style={styles.total}>
          <AppText variant="metric">{shownCount}</AppText>
          <AppText variant="caption" color="textMuted">
            {t('home.meds.doses', { count: doseCount })}
          </AppText>
        </View>
      </View>

      {doses.length > 0 ? (
        <View style={styles.columns}>
          {doses.map((dose, index) => (
            <Animated.View
              key={dose.slot}
              entering={
                reducedMotion
                  ? undefined
                  : FadeInUp.delay(350 + index * 90)
                      .springify()
                      .damping(16)
              }
              style={[
                styles.column,
                { borderLeftColor: dose === next ? ARC_COLORS.nextDose : ARC_COLORS.dose },
              ]}>
              <AppText variant="label" color="textMuted">
                {t(`slots.${dose.slot}`)}
              </AppText>
              <AppText variant="bodyStrong">{formatClockTime(dose.time, language)}</AppText>
            </Animated.View>
          ))}
        </View>
      ) : null}

      <View style={styles.arcArea}>
        <Svg width="100%" height="100%" viewBox="0 0 300 165">
          <Path
            d={arcPath(0, 1)}
            stroke={ARC_COLORS.track}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
          />
          <AnimatedPath
            d={arcPath(0, 1)}
            stroke={ARC_COLORS.elapsed}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={[ARC_LENGTH, ARC_LENGTH]}
            fill="none"
            animatedProps={elapsedProps}
          />
          {doses.map((dose, index) => (
            <DoseSegment
              key={dose.slot}
              dose={dose}
              index={index}
              reveal={reveal}
              color={
                dose === next
                  ? ARC_COLORS.nextDose
                  : dose.minutes <= nowMinutes
                    ? ARC_COLORS.pastDose
                    : ARC_COLORS.dose
              }
            />
          ))}
          <AnimatedCircle
            r={9}
            fill={Colors.surface}
            stroke={Colors.primaryStrong}
            strokeWidth={4}
            animatedProps={nowDotProps}
          />
        </Svg>

        <View style={styles.centre} pointerEvents="none">
          {doses.length === 0 ? (
            <AppText color="textMuted" align="center">
              {t('home.meds.none')}
            </AppText>
          ) : next ? (
            <>
              <AppText variant="label" color="textMuted" align="center">
                {t('home.meds.nextIn', { time: countdown })}
              </AppText>
              <AppText variant="heading" align="center" numberOfLines={1}>
                {next.medicines.map((medicine) => medicine.displayName).join(', ')}
              </AppText>
              <AppText color="textMuted" align="center">
                {formatClockTime(next.time, language)}
              </AppText>
            </>
          ) : (
            <AppText color="textMuted" align="center">
              {t('home.meds.doneForToday')}
            </AppText>
          )}
        </View>
      </View>

      <View style={styles.scale}>
        <AppText variant="label" color="textMuted">
          {formatClockTime('06:00', language)}
        </AppText>
        <AppText variant="label" color="textMuted">
          {formatClockTime('15:00', language)}
        </AppText>
        <AppText variant="label" color="textMuted">
          {formatClockTime('00:00', language)}
        </AppText>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  total: {
    alignItems: 'flex-end',
  },
  columns: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  column: {
    flex: 1,
    borderLeftWidth: 3,
    paddingLeft: Spacing.sm,
  },
  arcArea: {
    width: '100%',
    aspectRatio: 300 / 165,
  },
  centre: {
    position: 'absolute',
    left: '18%',
    right: '18%',
    bottom: 4,
    alignItems: 'center',
    gap: 2,
  },
  scale: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -Spacing.sm,
  },
});
