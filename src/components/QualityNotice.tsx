import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { Text } from './Text';
import type { AnalysisQuality } from '../features/analysis/types';

/**
 * Surfaces what the scan could not measure well.
 *
 * A body-composition read-out invites trust it has not necessarily earned, so
 * every capture problem the pipeline detected is shown next to the numbers
 * rather than buried — otherwise an inflated waist from fused arms reads as a
 * fact about the user's body.
 */
export function QualityNotice({
  quality,
  style,
}: {
  quality: AnalysisQuality;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const { t } = useI18n();

  if (quality.warnings.length === 0) return null;

  const severe = quality.score < 0.6;
  const tint = severe ? theme.colors.danger : theme.colors.warning;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.scheme === 'dark' ? 'rgba(245,158,11,0.12)' : '#FFF7E8',
          borderColor: theme.scheme === 'dark' ? 'rgba(245,158,11,0.3)' : '#FDE9C4',
          borderRadius: theme.radii.md,
        },
        style,
      ]}
      accessibilityRole="alert"
    >
      <View style={styles.header}>
        <Ionicons name="alert-circle-outline" size={16} color={tint} />
        <Text variant="calloutMedium" color={tint} style={{ marginLeft: 6 }}>
          {t.quality.title}
        </Text>
      </View>
      {quality.warnings.map((warning) => (
        <Text key={warning} variant="caption" tone="secondary" style={{ marginTop: 4 }}>
          • {t.quality.warnings[warning]}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 12, borderWidth: StyleSheet.hairlineWidth },
  header: { flexDirection: 'row', alignItems: 'center' },
});
