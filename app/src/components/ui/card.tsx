import { StyleSheet, View, type ViewProps } from 'react-native';

import { Colors, Radius, Spacing, type ThemeColor } from '@/constants/theme';

type CardProps = ViewProps & {
  tone?: Extract<
    ThemeColor,
    'surface' | 'surfaceMuted' | 'primarySoft' | 'dangerSoft' | 'skySoft' | 'limeSoft'
  >;
};

export function Card({ tone = 'surface', style, ...rest }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: Colors[tone] },
        tone === 'surface' && styles.outlined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    padding: Spacing.xl - Spacing.xs,
    gap: Spacing.sm,
  },
  outlined: {
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
