import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeProvider';
import { Button } from './Button';
import { ScreenHeader } from './ScreenHeader';
import { Text } from './Text';

export interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Renders a header above the state, for full-screen empties. */
  showHeader?: boolean;
  headerTitle?: string;
}

export function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
  showHeader = false,
  headerTitle,
}: EmptyStateProps) {
  const theme = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {showHeader ? <ScreenHeader title={headerTitle ?? title} /> : null}
      <View style={styles.body}>
        <View style={[styles.icon, { backgroundColor: theme.colors.accentSoft }]}>
          <Ionicons name={icon} size={30} color={theme.colors.accent} />
        </View>
        <Text variant="title2" align="center" style={{ marginTop: theme.spacing.xl }}>
          {title}
        </Text>
        <Text variant="callout" tone="secondary" align="center" style={{ marginTop: theme.spacing.sm }}>
          {body}
        </Text>
        {actionLabel && onAction ? (
          <Button
            label={actionLabel}
            onPress={onAction}
            fullWidth={false}
            style={{ marginTop: theme.spacing.xxl }}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36 },
  icon: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
