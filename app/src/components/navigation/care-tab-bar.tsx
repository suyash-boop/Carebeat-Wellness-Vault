import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Fragment, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { VoiceMicButton } from '@/features/assistant/components/voice-mic-button';
import { useVoiceAssistantContext } from '@/features/assistant/voice-assistant-context';
import { selectionFeedback } from '@/lib/haptics';

const TAB_ICONS: Record<string, IconName> = {
  index: 'home',
  ecg: 'doctor',
  care: 'care',
  profile: 'profile',
};

/** The voice button sits in the middle of the bar, after this tab. */
const VOICE_BUTTON_AFTER = 'ecg';

const BAR_HEIGHT = 70;
const ITEM_PADDING_TOP = 10;
const PILL_WIDTH = 56;
const PILL_HEIGHT = 34;
const SLIDE_SPRING = { damping: 18, stiffness: 220, mass: 0.8 };
const POP_SPRING = { damping: 12, stiffness: 260 };

type Layout = { x: number; width: number };

function TabItem({
  label,
  icon,
  focused,
  onPress,
  onLongPress,
  onLayout,
  testID,
}: {
  label: string;
  icon: IconName;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onLayout: (layout: Layout) => void;
  testID?: string;
}) {
  const reducedMotion = useReducedMotion();
  const focus = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    focus.set(reducedMotion ? (focused ? 1 : 0) : withSpring(focused ? 1 : 0, POP_SPRING));
  }, [focus, focused, reducedMotion]);

  // The active icon lifts and grows a little as the highlight arrives.
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -2 * focus.get() }, { scale: 1 + 0.12 * focus.get() }],
  }));

  return (
    <Pressable
      role="tab"
      aria-selected={focused}
      accessibilityLabel={label}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      onLayout={(event) => onLayout(event.nativeEvent.layout)}
      style={styles.item}>
      <Animated.View style={[styles.iconSlot, iconStyle]}>
        <Icon name={icon} size={24} color={focused ? Colors.primaryStrong : Colors.textMuted} />
      </Animated.View>
      <AppText variant="label" color={focused ? 'text' : 'textMuted'} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

/**
 * Floating pill tab bar. A soft red highlight slides to the active tab, labels
 * stay visible for older users, and the raised voice button sits in the
 * middle. The row is tall enough to contain the raised button, so its whole
 * area stays tappable on Android.
 */
export function CareTabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const { setTabBarHeight } = useVoiceAssistantContext();
  const reducedMotion = useReducedMotion();
  const [layouts, setLayouts] = useState<Record<string, Layout>>({});

  const focusedKey = state.routes[state.index]?.key;
  const target = focusedKey ? layouts[focusedKey] : undefined;
  const pillX = useSharedValue(0);
  const pillVisible = useSharedValue(0);

  useEffect(() => {
    if (!target) return;
    const x = target.x + target.width / 2 - PILL_WIDTH / 2;
    // The first placement jumps into position; later changes slide.
    if (pillVisible.get() === 0 || reducedMotion) {
      pillX.set(x);
      pillVisible.set(1);
    } else {
      pillX.set(withSpring(x, SLIDE_SPRING));
    }
  }, [target, pillX, pillVisible, reducedMotion]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillVisible.get(),
    transform: [{ translateX: pillX.get() }],
  }));

  return (
    <View
      onLayout={(event) => setTabBarHeight(event.nativeEvent.layout.height)}
      style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}>
      <View style={styles.container}>
        <View style={[styles.background, styles.shadow]} />
        <View role="tablist" style={styles.row}>
          <Animated.View style={[styles.pill, pillStyle]} pointerEvents="none" />
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const focused = state.index === index;
            const label = options.title ?? route.name;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                selectionFeedback();
                navigation.navigate(route.name, route.params);
              }
            };

            return (
              <Fragment key={route.key}>
                <TabItem
                  label={label}
                  icon={TAB_ICONS[route.name] ?? 'home'}
                  focused={focused}
                  testID={options.tabBarButtonTestID}
                  onPress={onPress}
                  onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
                  onLayout={(layout) =>
                    setLayouts((current) =>
                      current[route.key]?.x === layout.x &&
                      current[route.key]?.width === layout.width
                        ? current
                        : { ...current, [route.key]: layout },
                    )
                  }
                />
                {route.name === VOICE_BUTTON_AFTER ? <VoiceMicButton /> : null}
              </Fragment>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: BAR_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  shadow: Platform.select({
    web: { boxShadow: '0 12px 32px rgba(23, 24, 28, 0.10)' },
    default: {
      shadowColor: '#17181C',
      shadowOpacity: 0.1,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
      elevation: 8,
    },
  }) as object,
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.xs,
  },
  pill: {
    position: 'absolute',
    left: 0,
    bottom: BAR_HEIGHT - ITEM_PADDING_TOP - PILL_HEIGHT,
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primarySoft,
  },
  item: {
    flex: 1,
    height: BAR_HEIGHT,
    alignItems: 'center',
    paddingTop: ITEM_PADDING_TOP,
    gap: 2,
  },
  iconSlot: {
    height: PILL_HEIGHT,
    justifyContent: 'center',
  },
});
