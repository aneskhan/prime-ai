import React from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import type { TypographyVariant } from '../theme/tokens';

export interface TextProps extends RNTextProps {
  variant?: TypographyVariant;
  /** Theme colour key, or any literal colour. */
  tone?: 'primary' | 'secondary' | 'tertiary' | 'accent' | 'inverse' | 'danger' | 'warning';
  align?: TextStyle['textAlign'];
  color?: string;
}

export function Text({
  variant = 'body',
  tone = 'primary',
  align,
  color,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme();

  const toneColor = {
    primary: theme.colors.text,
    secondary: theme.colors.textSecondary,
    tertiary: theme.colors.textTertiary,
    accent: theme.colors.accent,
    inverse: theme.colors.textInverse,
    danger: theme.colors.danger,
    warning: theme.colors.warning,
  }[tone];

  return (
    <RNText
      // Long Russian labels overflow badly at the largest accessibility sizes,
      // so text scales but stops short of breaking every layout.
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[theme.typography[variant] as TextStyle, { color: color ?? toneColor, textAlign: align }, style]}
    />
  );
}
