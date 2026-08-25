import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface MetricRowProps {
  label: string;
  /** Preformatted, e.g. "1.78", "92%", "14–16%". */
  value: string;
  /**
   * 0..1 fill of the track. Null renders the row without a bar, which is how an
   * unmeasurable metric is shown rather than as an empty bar reading as zero.
   */
  progress: number | null;
  icon?: React.ReactNode;
  /** Tints the value and bar when the metric sits in the target band. */
  highlighted?: boolean;
  hint?: string;
}

export function MetricRow({
  label,
  value,
  progress,
  icon,
  highlighted = false,
  hint,
}: MetricRowProps) {
  const theme = useTheme();
  const barColor = highlighted ? theme.colors.accent : theme.colors.textSecondary;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label}: ${value}`}
    >
      <View style={styles.header}>
        {icon ? <View style={{ marginRight: theme.spacing.sm }}>{icon}</View> : null}
        <Text variant="callout" tone="secondary" style={styles.label} numberOfLines={2}>
          {label}
        </Text>
        <Text variant="bodyMedium" tone={highlighted ? 'accent' : 'primary'}>
          {value}
        </Text>
      </View>

      {progress != null ? (
        <View
          style={[
            styles.track,
            { backgroundColor: theme.colors.track, borderRadius: theme.radii.pill },
          ]}
        >
          <View
            style={{
              width: `${Math.round(Math.max(0, Math.min(1, progress)) * 100)}%`,
              height: '100%',
              backgroundColor: barColor,
              borderRadius: theme.radii.pill,
            }}
          />
        </View>
      ) : null}

      {hint ? (
        <Text variant="caption" tone="tertiary" style={{ marginTop: 4 }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 8 },
  header: { flexDirection: 'row', alignItems: 'center' },
  label: { flex: 1, marginRight: 8 },
  track: { height: 6, marginTop: 8, overflow: 'hidden' },
});
