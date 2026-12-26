import { StyleSheet, Text, type TextProps } from 'react-native';

import {
  Colors,
  Fonts,
  Typography,
  type ThemeColor,
  type TypographyVariant,
} from '@/constants/theme';

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: ThemeColor;
  align?: 'left' | 'center' | 'right';
};

export function AppText({ variant = 'body', color = 'text', align, style, ...rest }: AppTextProps) {
  return (
    <Text
      style={[
        styles.base,
        Typography[variant],
        { color: Colors[color] },
        align && { textAlign: align },
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: Fonts.sans,
  },
});
