import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Colors, Radius, Spacing, type Accent } from '@/constants/theme';

type ListRowProps = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  accent?: Accent;
  /** Trailing content, e.g. a time label. Ignored when `onRemove` is set. */
  trailing?: ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
};

export function ListRow({
  title,
  subtitle,
  icon,
  accent = 'neutral',
  trailing,
  onRemove,
  removeLabel,
}: ListRowProps) {
  return (
    <View style={styles.row}>
      {icon ? <IconBadge icon={icon} accent={accent} size={44} /> : null}
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" color="textMuted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {onRemove ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={removeLabel ? `${removeLabel}: ${title}` : title}
          hitSlop={8}
          onPress={onRemove}
          style={({ pressed }) => [
            styles.remove,
            { backgroundColor: pressed ? Colors.border : Colors.surfaceMuted },
          ]}>
          <Icon name="trash" size={20} color={Colors.textMuted} />
        </Pressable>
      ) : (
        trailing
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  remove: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
