import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { HeartGlyph } from '@/components/ui/heart-glyph';
import { Colors } from '@/constants/theme';

/**
 * Central icon registry: SF Symbols on iOS, Material Symbols on Android/web.
 * Screens refer to icons by semantic name so platform names live in one place.
 */
const ICONS = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  ecg: { ios: 'waveform.path.ecg', android: 'monitor_heart', web: 'monitor_heart' },
  mic: { ios: 'mic.fill', android: 'mic', web: 'mic' },
  stop: { ios: 'stop.fill', android: 'stop', web: 'stop' },
  speaker: { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' },
  hospital: { ios: 'cross.case.fill', android: 'local_hospital', web: 'local_hospital' },
  directions: {
    ios: 'arrow.triangle.turn.up.right.diamond.fill',
    android: 'directions',
    web: 'directions',
  },
  location: { ios: 'location.fill', android: 'my_location', web: 'my_location' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  patch: { ios: 'bandage.fill', android: 'healing', web: 'healing' },
  care: { ios: 'pills.fill', android: 'medication', web: 'medication' },
  profile: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  emergency: { ios: 'staroflife.fill', android: 'emergency', web: 'emergency' },
  phone: { ios: 'phone.fill', android: 'call', web: 'call' },
  family: { ios: 'person.2.fill', android: 'group', web: 'group' },
  language: { ios: 'globe', android: 'language', web: 'language' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  circle: { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  heart: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  calendar: { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  arrowUpRight: { ios: 'arrow.up.right', android: 'arrow_outward', web: 'arrow_outward' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  checkmark: { ios: 'checkmark', android: 'check', web: 'check' },
  plus: { ios: 'plus', android: 'add', web: 'add' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  note: { ios: 'note.text', android: 'description', web: 'description' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  send: { ios: 'arrow.up', android: 'send', web: 'send' },
  sparkle: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  cloudDone: { ios: 'checkmark.icloud', android: 'cloud_done', web: 'cloud_done' },
  cloudPending: { ios: 'icloud.and.arrow.up', android: 'cloud_upload', web: 'cloud_upload' },
  phoneOnly: { ios: 'iphone', android: 'smartphone', web: 'smartphone' },
  doctor: { ios: 'stethoscope', android: 'stethoscope', web: 'stethoscope' },
  rateUp: { ios: 'arrow.up.heart.fill', android: 'arrow_circle_up', web: 'arrow_circle_up' },
  rateDown: {
    ios: 'arrow.down.heart.fill',
    android: 'arrow_circle_down',
    web: 'arrow_circle_down',
  },
  signalLost: {
    ios: 'antenna.radiowaves.left.and.right.slash',
    android: 'signal_disconnected',
    web: 'signal_disconnected',
  },
  trend: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up', web: 'trending_up' },
  symptoms: { ios: 'list.bullet.clipboard', android: 'assignment', web: 'assignment' },
} as const satisfies Record<string, React.ComponentProps<typeof SymbolView>['name']>;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
};

/**
 * Decorative by default; give the surrounding control the accessible label.
 * The heart is CareBeat's own glossy illustration rather than a system glyph,
 * so it keeps its colours whatever `color` is passed.
 */
export function Icon({ name, size = 24, color = Colors.text }: IconProps) {
  if (name === 'heart') return <HeartGlyph size={Math.round(size * 1.1)} />;
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
