import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { ScoreChart } from '../components/ScoreChart';
import { BodyFigure } from '../components/BodyFigure';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState } from '../components/EmptyState';
import { SegmentedControl } from '../components/SegmentedControl';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { useScans } from '../features/scans/ScansProvider';
import { formatDelta, formatScore } from '../features/analysis/present';
import type { RootStackParamList } from '../navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

type RangeKey = 'all' | 'year' | 'halfYear' | 'quarter';

const RANGE_DAYS: Record<RangeKey, number | null> = {
  all: null,
  year: 365,
  halfYear: 182,
  quarter: 91,
};

export function ProgressScreen() {
  const theme = useTheme();
  const { t, tag } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const navigation = useNavigation<Navigation>();
  const { scans } = useScans();

  const [range, setRange] = useState<RangeKey>('all');

  const filtered = useMemo(() => {
    const days = RANGE_DAYS[range];
    if (days == null) return scans;
    const since = Date.now() - days * 24 * 60 * 60 * 1000;
    return scans.filter((scan) => scan.createdAt >= since);
  }, [scans, range]);

  // The chart reads oldest → newest; the list reads newest first.
  const chartPoints = useMemo(
    () =>
      [...filtered]
        .reverse()
        .map((scan) => ({ createdAt: scan.createdAt, primeScore: scan.primeScore })),
    [filtered],
  );

  const dateFormat = new Intl.DateTimeFormat(tag, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (scans.length === 0) {
    return (
      <EmptyState
        icon="trending-up-outline"
        title={t.progress.emptyTitle}
        body={t.progress.emptyBody}
        actionLabel={t.home.scanCta}
        onAction={() => navigation.navigate('Scan')}
        showHeader
        headerTitle={t.progress.title}
      />
    );
  }

  const chartWidth = width - theme.spacing.lg * 2 - theme.spacing.lg * 2;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScreenHeader title={t.progress.title} showBack={false} />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.huge,
        }}
        showsVerticalScrollIndicator={false}
      >
        <SegmentedControl
          style={{ marginTop: theme.spacing.md }}
          options={(Object.keys(RANGE_DAYS) as RangeKey[]).map((key) => ({
            key,
            label: t.progress.ranges[key],
          }))}
          selected={range}
          onSelect={setRange}
        />

        <Card style={{ marginTop: theme.spacing.md }}>
          <Text variant="bodyMedium">{t.progress.dynamics}</Text>
          {chartPoints.length > 0 ? (
            <View style={{ marginTop: theme.spacing.md }}>
              <ScoreChart points={chartPoints} width={chartWidth} localeTag={tag} />
            </View>
          ) : (
            <Text variant="callout" tone="secondary" style={{ marginTop: theme.spacing.sm }}>
              {t.progress.emptyBody}
            </Text>
          )}
        </Card>

        <Text variant="title3" style={{ marginTop: theme.spacing.xxl }}>
          {t.progress.history}
        </Text>

        {filtered.map((scan, index) => {
          const previous = filtered[index + 1];
          const delta = previous
            ? Math.round((scan.primeScore - previous.primeScore) * 10) / 10
            : null;

          return (
            <Card
              key={scan.id}
              style={{ marginTop: theme.spacing.md }}
              onPress={() => navigation.navigate('Result', { scanId: scan.id })}
              accessibilityLabel={`${dateFormat.format(new Date(scan.createdAt))}, Prime Score ${formatScore(scan.primeScore)}`}
            >
              <View style={styles.row}>
                <View style={[styles.thumb, { backgroundColor: theme.colors.surfaceSunken }]}>
                  <BodyFigure size={42} />
                </View>

                <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
                  <Text variant="caption" tone="tertiary">
                    {dateFormat.format(new Date(scan.createdAt))}
                  </Text>
                  <Text variant="bodyMedium" style={{ marginTop: 2 }}>
                    Prime Score
                  </Text>
                  {delta != null && delta !== 0 ? (
                    <Text
                      variant="caption"
                      tone={delta > 0 ? 'accent' : 'secondary'}
                      style={{ marginTop: 2 }}
                    >
                      {formatDelta(delta)}
                    </Text>
                  ) : null}
                </View>

                <Text variant="title3" tone="accent">
                  {formatScore(scan.primeScore)}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={theme.colors.textTertiary}
                  style={{ marginLeft: 4 }}
                />
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 46, height: 54, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
