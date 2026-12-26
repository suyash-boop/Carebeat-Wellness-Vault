import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Accents, Colors, Radius, type Accent } from '@/constants/theme';

type IconBadgeProps = {
  icon: IconName;
  accent?: Accent;
  size?: number;
  /** Use a white circle so the badge stays visible on an already-tinted card. */
  onTinted?: boolean;
};

/** An icon on a soft pastel circle, as used in card corners and lists. */
export function IconBadge({
  icon,
  accent = 'neutral',
  size = 48,
  onTinted = false,
}: IconBadgeProps) {
  const { background, foreground } = Accents[accent];

  return (
    <View
      style={[
        styles.badge,
        { width: size, height: size, backgroundColor: onTinted ? Colors.surface : background },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Icon name={icon} size={Math.round(size * 0.5)} color={foreground} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
