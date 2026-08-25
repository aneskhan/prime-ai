import React, { useMemo } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { ScoreGauge } from '../components/ScoreGauge';
import { MetricRow } from '../components/MetricRow';
import { BodyFigure } from '../components/BodyFigure';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState } from '../components/EmptyState';
import { QualityNotice } from '../components/QualityNotice';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { useScans } from '../features/scans/ScansProvider';
import { formatScore, metricViews, verdictFor } from '../features/analysis/present';
import type { RootStackParamList } from '../navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'Result'>;

const METRIC_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  shoulderToWaist: 'triangle-outline',
  chestToWaist: 'ellipse-outline',
  waistToHip: 'resize-outline',
  symmetry: 'swap-horizontal-outline',
  muscleIndex: 'barbell-outline',
  bodyFat: 'water-outline',
};

export function ResultScreen({ embedded = false }: { embedded?: boolean }) {
  const theme = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const { scans, latest } = useScans();

  const scanId = route.params?.scanId;
  const scan = useMemo(
    () => (scanId != null ? scans.find((item) => item.id === scanId) ?? null : latest),
    [scanId, scans, latest],
  );

  if (!scan) {
    return (
      <EmptyState
        icon="scan-outline"
        title={t.home.emptyTitle}
        body={t.home.emptyBody}
        actionLabel={t.home.scanCta}
        onAction={() => navigation.navigate('Scan')}
        showHeader={!embedded}
        headerTitle={t.result.title}
      />
    );
  }

  const result = scan.result;
  const metrics = metricViews(result, t);
  const bodyType = t.bodyTypes[result.bodyType.id];

  const share = async () => {
    await Share.share({
      message: `${t.common.appName} — Prime Score ${formatScore(scan.primeScore)}${t.common.of10}. ${bodyType.name}.`,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScreenHeader
        title={t.result.title}
        showBack={!embedded}
        rightIcon="share-outline"
        onRightPress={share}
        rightLabel={t.result.shareCta}
      />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.huge,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <View style={styles.scoreRow}>
            <View style={{ flex: 1 }}>
              <Text variant="callout" tone="secondary">
                Prime Score
              </Text>
              <View style={styles.scoreValue}>
                <Text variant="display" tone="accent">
                  {formatScore(scan.primeScore)}
                </Text>
                <Text variant="body" tone="tertiary" style={{ marginBottom: 8, marginLeft: 2 }}>
                  {t.common.of10}
                </Text>
              </View>
              <Text variant="calloutMedium">{verdictFor(scan.primeScore, t)}</Text>
              <Text variant="callout" tone="secondary">
                {t.result.potential}
              </Text>
            </View>
            <ScoreGauge score={scan.primeScore} />
          </View>
        </Card>

        <QualityNotice quality={result.quality} style={{ marginTop: theme.spacing.md }} />

        <Card style={{ marginTop: theme.spacing.md }}>
          <Text variant="title3">{t.result.proportions}</Text>
          <View style={{ marginTop: theme.spacing.xs }}>
            {metrics.map((metric) => (
              <MetricRow
                key={metric.key}
                label={metric.label}
                value={metric.value}
                progress={metric.progress}
                highlighted={metric.highlighted}
                icon={
                  <Ionicons
                    name={METRIC_ICONS[metric.key] ?? 'ellipse-outline'}
                    size={16}
                    color={theme.colors.textTertiary}
                  />
                }
              />
            ))}
          </View>
          <Text variant="caption" tone="tertiary" style={{ marginTop: theme.spacing.sm }}>
            {t.result.estimateNote}
          </Text>
        </Card>

        <Card style={{ marginTop: theme.spacing.md }}>
          <Text variant="title3">{t.result.bodyTypeTitle}</Text>
          <View style={styles.bodyTypeRow}>
            <View style={[styles.bodyTypeArt, { backgroundColor: theme.colors.surfaceSunken }]}>
              <BodyFigure size={96} showTaper />
            </View>
            <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
              <Text variant="bodyMedium">{bodyType.name}</Text>
              {result.bodyType.isPrime ? (
                <Text variant="caption" tone="accent" style={{ marginTop: 2 }}>
                  Prime
                </Text>
              ) : null}
              <Text variant="callout" tone="secondary" style={{ marginTop: theme.spacing.xs }}>
                {bodyType.body}
              </Text>
            </View>
          </View>
          <Text
            variant="calloutMedium"
            tone="accent"
            style={{ marginTop: theme.spacing.md }}
            accessibilityRole="button"
            onPress={() => navigation.navigate('Proportions', { scanId: scan.id })}
          >
            {t.common.more}
          </Text>
        </Card>

        <Button
          label={t.proportions.title}
          onPress={() => navigation.navigate('Proportions', { scanId: scan.id })}
          style={{ marginTop: theme.spacing.xl }}
        />
        <Button
          label={t.recommendations.title}
          variant="secondary"
          onPress={() => navigation.navigate('Recommendations', { scanId: scan.id })}
          style={{ marginTop: theme.spacing.sm }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scoreRow: { flexDirection: 'row', alignItems: 'center' },
  scoreValue: { flexDirection: 'row', alignItems: 'flex-end' },
  bodyTypeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  bodyTypeArt: { width: 92, height: 116, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
