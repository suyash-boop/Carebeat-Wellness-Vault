import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Accents, Radius, Spacing, type Accent } from '@/constants/theme';

/** A small labelled figure on a pastel chip, e.g. "Low · 56". */
export function StatChip({ label, value, tone }: { label: string; value: string; tone: Accent }) {
  return (
    <View style={[styles.chip, { backgroundColor: Accents[tone].background }]}>
      <AppText variant="label" color="textMuted">
        {label}
      </AppText>
      <AppText variant="bodyStrong">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexGrow: 1,
    // Two per row: a tidy grid that leaves room for longer Hindi labels.
    minWidth: '45%',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});
