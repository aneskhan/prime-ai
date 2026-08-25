import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';

import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'large' | 'medium' | 'small';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  /** Rendered before the label; use for the camera glyph on the scan CTA. */
  icon?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

const HEIGHTS: Record<ButtonSize, number> = { large: 54, medium: 46, small: 36 };

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'large',
  disabled = false,
  loading = false,
  icon,
  fullWidth = true,
  style,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const inactive = disabled || loading;

  const background = {
    primary: theme.colors.accent,
    secondary: theme.colors.surfaceRaised,
    ghost: 'transparent',
    danger: theme.colors.danger,
  }[variant];

  const foreground = {
    primary: theme.colors.onAccent,
    secondary: theme.colors.text,
    ghost: theme.colors.accent,
    danger: theme.colors.textInverse,
  }[variant];

  const handlePress = useCallback(() => {
    // Confirmation feedback on iOS only: Android's own key-press haptics
    // already fire for Pressable, and doubling them feels like a stutter.
    if (Platform.OS === 'ios') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  }, [onPress]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      accessibilityHint={accessibilityHint}
      disabled={inactive}
      onPress={handlePress}
      android_ripple={
        variant === 'ghost'
          ? { color: theme.colors.accentSoft, borderless: true }
          : { color: 'rgba(255,255,255,0.22)' }
      }
      style={({ pressed }) => [
        styles.base,
        {
          height: HEIGHTS[size],
          borderRadius: size === 'small' ? theme.radii.sm : theme.radii.md,
          backgroundColor: background,
          borderWidth: variant === 'secondary' ? StyleSheet.hairlineWidth : 0,
          borderColor: theme.colors.borderStrong,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          paddingHorizontal: fullWidth ? theme.spacing.lg : theme.spacing.xl,
          opacity: inactive ? 0.45 : 1,
        },
        // iOS has no ripple, so the press state is carried by opacity there.
        pressed && Platform.OS === 'ios' ? { opacity: 0.7 } : null,
        variant === 'primary' && !inactive ? theme.elevation(1, theme.colors.accent) : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <View style={styles.content}>
          {icon ? <View style={{ marginRight: theme.spacing.sm }}>{icon}</View> : null}
          <Text
            variant={size === 'small' ? 'calloutMedium' : 'bodyMedium'}
            color={foreground}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
