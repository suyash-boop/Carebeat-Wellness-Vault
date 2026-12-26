import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { type IconName } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Colors, Radius, Spacing, type Accent } from '@/constants/theme';

type EmptyStateProps = {
  icon: IconName;
  accent?: Accent;
  title: string;
  body: string;
  action?: ReactNode;
};

export function EmptyState({ icon, accent = 'primary', title, body, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <IconBadge icon={icon} accent={accent} size={80} />
      <AppText variant="title" align="center" accessibilityRole="header">
        {title}
      </AppText>
      <AppText color="textMuted" align="center">
        {body}
      </AppText>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xxxl,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  action: {
    alignSelf: 'stretch',
    marginTop: Spacing.lg,
  },
});
