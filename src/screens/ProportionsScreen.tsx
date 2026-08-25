import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { BodyFigure } from '../components/BodyFigure';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState } from '../components/EmptyState';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { useScans } from '../features/scans/ScansProvider';
import { formatCm, meetsPrimeRange, primeRanges } from '../features/analysis/present';
import { buildRecommendations } from '../features/analysis/score';
import type { RootStackParamList } from '../navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'Proportions'>;

const ADVICE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  narrowWaist: 'resize-outline',
  widenShoulders: 'barbell-outline',
  buildChest: 'body-outline',
  improvePosture: 'accessibility-outline',
  fixSymmetry: 'swap-horizontal-outline',
  addLowerBody: 'walk-outline',
  maintain: 'checkmark-circle-outline',
};

export function ProportionsScreen() {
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
        icon="analytics-outline"
        title={t.home.emptyTitle}
        body={t.home.emptyBody}
        actionLabel={t.home.scanCta}
        onAction={() => navigation.navigate('Scan')}
        showHeader
        headerTitle={t.proportions.title}
      />
    );
  }

  const result = scan.result;
  const bodyType = t.bodyTypes[result.bodyType.id];
  const ranges = primeRanges(result.subject.sex, t);
  const met = meetsPrimeRange(result.ratios, result.subject.sex);
  const advice = buildRecommendations(result.ratios, result.subject.sex);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScreenHeader title={t.proportions.title} />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.huge,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <View style={styles.figureRow}>
            <View style={styles.figure}>
              <BodyFigure
                size={230}
                showSites
                siteLabels={{
                  shoulders: `${formatCm(scan.shouldersCm)} ${t.common.cm}`,
                  chest: `${formatCm(scan.chestCm)} ${t.common.cm}`,
                  waist: `${formatCm(scan.waistCm)} ${t.common.cm}`,
                  hips: `${formatCm(scan.hipsCm)} ${t.common.cm}`,
                }}
              />
            </View>

            <View style={styles.sideColumn}>
              <Text variant="caption" tone="tertiary">
                {t.proportions.yourType}
              </Text>
              <Text variant="bodyMedium" style={{ marginTop: 2 }}>
                {bodyType.name}
              </Text>
              {result.bodyType.isPrime ? (
                <Text variant="calloutMedium" tone="accent">
                  Prime
                </Text>
              ) : null}
              <Text variant="caption" tone="secondary" style={{ marginTop: theme.spacing.sm }}>
                {bodyType.body}
              </Text>
            </View>
          </View>

          <Text variant="caption" tone="tertiary" style={{ marginTop: theme.spacing.md }}>
            {t.result.estimateNote}
          </Text>
        </Card>

        <Card style={{ marginTop: theme.spacing.md, backgroundColor: theme.colors.accentSoft }}>
          <Text variant="calloutMedium" tone="accent">
            {t.proportions.primeRange}
          </Text>
          {ranges.map((range, index) => (
            <View key={range.label} style={styles.rangeRow}>
              <Ionicons
                name={met[index] ? 'checkmark-circle' : 'ellipse-outline'}
                size={16}
                color={met[index] ? theme.colors.accent : theme.colors.textTertiary}
              />
              <Text variant="callout" tone="secondary" style={{ flex: 1, marginLeft: 8 }}>
                {range.label}
              </Text>
              <Text variant="calloutMedium">{range.value}</Text>
            </View>
          ))}
        </Card>

        <Card style={{ marginTop: theme.spacing.md }}>
          <Text variant="title3">{t.proportions.howToImprove}</Text>
          {advice.map((item) => {
            const copy = t.recommendations.items[item.id];
            return (
              <View key={item.id} style={styles.adviceRow}>
                <View style={[styles.adviceIcon, { backgroundColor: theme.colors.surfaceSunken }]}>
                  <Ionicons
                    name={ADVICE_ICONS[item.id] ?? 'bulb-outline'}
                    size={17}
                    color={theme.colors.accent}
                  />
                </View>
                <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
                  <Text variant="bodyMedium">{copy.title}</Text>
                  <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
                    {copy.body}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>

        <Button
          label={t.proportions.seeRecommendations}
          onPress={() => navigation.navigate('Recommendations', { scanId: scan.id })}
          style={{ marginTop: theme.spacing.xl }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  figureRow: { flexDirection: 'row', alignItems: 'flex-start' },
  figure: { alignItems: 'center', justifyContent: 'center' },
  sideColumn: { flex: 1, marginLeft: 12 },
  rangeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  adviceRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 14 },
  adviceIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
