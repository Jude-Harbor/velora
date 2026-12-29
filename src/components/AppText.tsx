import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { typography, TypographyVariant } from '@/theme/tokens';

interface Props extends TextProps {
  variant?: TypographyVariant;
  tone?: 'primary' | 'secondary' | 'tertiary' | 'accent' | 'danger' | 'onPrimary';
  weight?: TextStyle['fontWeight'];
  align?: TextStyle['textAlign'];
}

export function AppText({ variant = 'body', tone = 'primary', weight, align, style, ...rest }: Props) {
  const { colors } = useTheme();
  const color = {
    primary: colors.text,
    secondary: colors.textSecondary,
    tertiary: colors.textTertiary,
    accent: colors.primary,
    danger: colors.danger,
    onPrimary: colors.onPrimary,
  }[tone];
  return (
    <Text
      {...rest}
      style={[typography[variant] as TextStyle, { color }, weight ? { fontWeight: weight } : null, align ? { textAlign: align } : null, style]}
    />
  );
}
