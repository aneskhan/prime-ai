import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

export interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  level?: 0 | 1 | 2;
}

export function Card({
  children,
  style,
  padded = true,
  onPress,
  accessibilityLabel,
  level = 1,
}: CardProps) {
  const theme = useTheme();

  const surface: StyleProp<ViewStyle> = [
    {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radii.lg,
      padding: padded ? theme.spacing.lg : 0,
      // A hairline keeps cards legible in dark mode, where shadows vanish
      // against the near-black background.
      borderWidth: theme.scheme === 'dark' ? StyleSheet.hairlineWidth : 0,
      borderColor: theme.colors.border,
    },
    theme.elevation(level),
    style,
  ];

  if (!onPress) return <View style={surface}>{children}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      android_ripple={{ color: theme.colors.accentSoft }}
      style={({ pressed }) => [
        surface,
        { overflow: 'hidden' },
        pressed && Platform.OS === 'ios' ? { opacity: 0.75 } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}
