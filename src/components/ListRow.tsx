import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface ListRowProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  showChevron?: boolean;
  destructive?: boolean;
  /** Suppresses the separator on the final row of a grouped card. */
  isLast?: boolean;
}

export function ListRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  showChevron = false,
  destructive = false,
  isLast = false,
}: ListRowProps) {
  const theme = useTheme();
  const tint = destructive ? theme.colors.danger : theme.colors.accent;

  const content = (
    <View style={styles.container}>
      {icon ? (
        <View style={[styles.icon, { backgroundColor: theme.colors.surfaceSunken }]}>
          <Ionicons name={icon} size={17} color={tint} />
        </View>
      ) : null}

      <View style={styles.text}>
        <Text variant="bodyMedium" tone={destructive ? 'danger' : 'primary'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {right}
      {showChevron ? (
        <Ionicons name="chevron-forward" size={18} color={theme.colors.textTertiary} />
      ) : null}
    </View>
  );

  const separator = isLast ? null : (
    <View
      style={[styles.separator, { backgroundColor: theme.colors.border, marginLeft: icon ? 64 : 16 }]}
    />
  );

  if (!onPress) {
    return (
      <View>
        {content}
        {separator}
      </View>
    );
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        android_ripple={{ color: theme.colors.accentSoft }}
        style={({ pressed }) => [pressed && Platform.OS === 'ios' ? { opacity: 0.6 } : null]}
      >
        {content}
      </Pressable>
      {separator}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 56,
  },
  icon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, marginLeft: 14, marginRight: 8 },
  separator: { height: StyleSheet.hairlineWidth },
});
