import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { Text } from './Text';

export interface ScreenHeaderProps {
  title: string;
  showBack?: boolean;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightPress?: () => void;
  rightLabel?: string;
  /** Removes the bottom hairline, for headers over a coloured hero. */
  transparent?: boolean;
}

/**
 * Shared header. The stack is configured with `headerShown: false` so that a
 * single implementation covers both platforms — Android gets no elevation
 * shadow, iOS keeps a hairline, and both keep the same 44/48pt hit targets.
 */
export function ScreenHeader({
  title,
  showBack = true,
  rightIcon,
  onRightPress,
  rightLabel,
  transparent = false,
}: ScreenHeaderProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const canGoBack = showBack && navigation.canGoBack();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + theme.spacing.xs,
          backgroundColor: transparent ? 'transparent' : theme.colors.background,
          borderBottomWidth: transparent ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.side}>
        {canGoBack ? (
          <HeaderButton
            icon={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'}
            label={t.common.back}
            onPress={() => navigation.goBack()}
          />
        ) : null}
      </View>

      <Text variant="bodyMedium" numberOfLines={1} style={styles.title} align="center">
        {title}
      </Text>

      <View style={[styles.side, styles.sideRight]}>
        {rightIcon && onRightPress ? (
          <HeaderButton icon={rightIcon} label={rightLabel ?? ''} onPress={onRightPress} />
        ) : null}
      </View>
    </View>
  );
}

function HeaderButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      android_ripple={{ color: theme.colors.accentSoft, borderless: true, radius: 22 }}
      style={({ pressed }) => [
        styles.button,
        pressed && Platform.OS === 'ios' ? { opacity: 0.6 } : null,
      ]}
    >
      <Ionicons name={icon} size={22} color={theme.colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  side: { width: 56, flexDirection: 'row', alignItems: 'center' },
  sideRight: { justifyContent: 'flex-end' },
  title: { flex: 1 },
  button: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
