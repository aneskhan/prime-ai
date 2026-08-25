import React, { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { BodyFigure } from '../components/BodyFigure';
import { Sparkline } from '../components/ScoreChart';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { useProfile } from '../features/profile/ProfileProvider';
import { useScans } from '../features/scans/ScansProvider';
import { formatDelta, formatScore, verdictFor } from '../features/analysis/present';
import type { RootStackParamList } from '../navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

interface QuickAction {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

export function HomeScreen() {
  const theme = useTheme();
  const { t, tag } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Navigation>();
  const { profile } = useProfile();
  const { latest, scans, scoreDelta, loading, refresh } = useScans();

  const trend = useMemo(
    () => scans.slice(0, 8).reverse().map((scan) => scan.primeScore),
    [scans],
  );

  const quickActions: QuickAction[] = [
    {
      key: 'history',
      label: t.home.actions.history,
      icon: 'time-outline',
      onPress: () => navigation.navigate('Tabs', { screen: 'Progress' }),
    },
    {
      key: 'compare',
      label: t.home.actions.compare,
      icon: 'git-compare-outline',
      onPress: () => navigation.navigate('Tabs', { screen: 'Progress' }),
    },
    {
      key: 'advice',
      label: t.home.actions.advice,
      icon: 'bulb-outline',
      onPress: () => navigation.navigate('Recommendations'),
    },
    {
      key: 'nutrition',
      label: t.home.actions.nutrition,
      icon: 'nutrition-outline',
      onPress: () => navigation.navigate('Paywall', { feature: 'nutrition' }),
    },
  ];

  const dateFormat = new Intl.DateTimeFormat(tag, {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
        paddingBottom: theme.spacing.xxxl,
      }}
      contentInsetAdjustmentBehavior="never"
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={refresh} tintColor={theme.colors.accent} />
      }
    >
      <View style={styles.brandRow}>
        <View style={styles.brand}>
          <View style={[styles.mark, { backgroundColor: theme.colors.accentSoft }]}>
            <Ionicons name="fitness" size={18} color={theme.colors.accent} />
          </View>
          <Text variant="title3">{t.common.appName}</Text>
        </View>
        <Card
          padded={false}
          level={0}
          onPress={() => navigation.navigate('Tabs', { screen: 'Profile' })}
          accessibilityLabel={t.profile.title}
          style={[styles.avatar, { backgroundColor: theme.colors.surfaceRaised }]}
        >
          <Ionicons name="person" size={20} color={theme.colors.textSecondary} />
        </Card>
      </View>

      {profile.name ? (
        <Text variant="body" tone="secondary" style={{ marginTop: theme.spacing.lg }}>
          {t.home.greeting(profile.name)}
        </Text>
      ) : null}

      <Text variant="title1" style={{ marginTop: theme.spacing.xs }}>
        {t.home.titleLine1}
      </Text>
      <Text variant="title1" tone="accent">
        {t.home.titleLine2}
      </Text>
      <Text variant="callout" tone="secondary" style={{ marginTop: theme.spacing.sm }}>
        {t.home.subtitle}
      </Text>

      <Card style={{ marginTop: theme.spacing.xl }}>
        {latest ? (
          <View style={styles.scoreRow}>
            <View style={styles.scoreText}>
              <Text variant="callout" tone="secondary">
                {t.home.yourScore}
              </Text>
              <View style={styles.scoreValueRow}>
                <Text variant="display" tone="accent">
                  {formatScore(latest.primeScore)}
                </Text>
                <Text variant="body" tone="tertiary" style={{ marginBottom: 8, marginLeft: 2 }}>
                  {t.common.of10}
                </Text>
              </View>
              <Text variant="calloutMedium">{verdictFor(latest.primeScore, t)}</Text>
              {scoreDelta != null ? (
                <Text
                  variant="caption"
                  tone={scoreDelta >= 0 ? 'accent' : 'secondary'}
                  style={{ marginTop: 2 }}
                >
                  {t.progress.delta(formatDelta(scoreDelta))}
                </Text>
              ) : null}
            </View>
            <BodyFigure size={116} showTaper />
          </View>
        ) : (
          <View style={styles.scoreRow}>
            <View style={styles.scoreText}>
              <Text variant="title3">{t.home.emptyTitle}</Text>
              <Text variant="callout" tone="secondary" style={{ marginTop: theme.spacing.xs }}>
                {t.home.emptyBody}
              </Text>
            </View>
            <BodyFigure size={104} />
          </View>
        )}

        <Button
          label={t.home.scanCta}
          onPress={() => navigation.navigate('Scan')}
          icon={<Ionicons name="camera" size={18} color={theme.colors.onAccent} />}
          style={{ marginTop: theme.spacing.lg }}
        />
      </Card>

      {latest ? (
        <>
          <View style={[styles.sectionHeader, { marginTop: theme.spacing.xxl }]}>
            <Text variant="title3">{t.home.lastAnalysis}</Text>
            <Text
              variant="calloutMedium"
              tone="accent"
              onPress={() => navigation.navigate('Tabs', { screen: 'Progress' })}
              accessibilityRole="button"
            >
              {t.common.seeAll}
            </Text>
          </View>

          <Card
            style={{ marginTop: theme.spacing.md }}
            onPress={() => navigation.navigate('Result', { scanId: latest.id })}
            accessibilityLabel={`${t.home.lastAnalysis}, ${formatScore(latest.primeScore)}`}
          >
            <View style={styles.historyRow}>
              <View style={[styles.thumb, { backgroundColor: theme.colors.surfaceSunken }]}>
                <BodyFigure size={44} />
              </View>
              <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
                <Text variant="caption" tone="tertiary">
                  {dateFormat.format(new Date(latest.createdAt))}
                </Text>
                <Text variant="bodyMedium" style={{ marginTop: 2 }}>
                  Prime Score
                </Text>
              </View>
              {trend.length > 1 ? <Sparkline points={trend} /> : null}
              <Text variant="title3" tone="accent" style={{ marginLeft: theme.spacing.md }}>
                {formatScore(latest.primeScore)}
              </Text>
            </View>
          </Card>
        </>
      ) : null}

      <Text variant="title3" style={{ marginTop: theme.spacing.xxl }}>
        {t.home.quickActions}
      </Text>
      <View style={styles.actionGrid}>
        {quickActions.map((action) => (
          <Card
            key={action.key}
            onPress={action.onPress}
            accessibilityLabel={action.label}
            style={[styles.actionCard, { marginTop: theme.spacing.md }]}
          >
            <View style={[styles.actionIcon, { backgroundColor: theme.colors.accentSoft }]}>
              <Ionicons name={action.icon} size={18} color={theme.colors.accent} />
            </View>
            <Text variant="caption" style={{ marginTop: theme.spacing.sm }} numberOfLines={2}>
              {action.label}
            </Text>
          </Card>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center' },
  mark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  scoreRow: { flexDirection: 'row', alignItems: 'center' },
  scoreText: { flex: 1 },
  scoreValueRow: { flexDirection: 'row', alignItems: 'flex-end' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  historyRow: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 48, height: 56, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  actionCard: { width: '48%', alignItems: 'flex-start' },
  actionIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
