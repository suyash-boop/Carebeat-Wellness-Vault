import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import { GetHelpButton } from '@/features/emergency/components/get-help-button';

type TabHeaderProps = {
  title: string;
  /** Show the CareBeat heart mark before the title (home screen). */
  brand?: boolean;
};

/** Large, left-aligned title with the always-present Get Help action. */
export function TabHeader({ title, brand = false }: TabHeaderProps) {
  const { top } = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: top + Spacing.md }]}>
      <View style={styles.inner}>
        <View style={styles.titleRow}>
          {brand ? <Icon name="heart" size={26} color={Colors.dangerStrong} /> : null}
          <AppText
            variant="title"
            accessibilityRole="header"
            numberOfLines={1}
            style={styles.title}>
            {title}
          </AppText>
        </View>
        <GetHelpButton />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexShrink: 1,
  },
  title: {
    flexShrink: 1,
  },
});
