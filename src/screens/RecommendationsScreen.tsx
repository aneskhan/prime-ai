import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState } from '../components/EmptyState';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { useScans } from '../features/scans/ScansProvider';
import { usePremium } from '../features/premium/PremiumProvider';
import type { RootStackParamList } from '../navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'Recommendations'>;

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  narrowWaist: 'resize-outline',
  widenShoulders: 'barbell-outline',
  buildChest: 'body-outline',
  improvePosture: 'accessibility-outline',
  fixSymmetry: 'swap-horizontal-outline',
  addLowerBody: 'walk-outline',
  maintain: 'checkmark-circle-outline',
};

/** Free users see the top priority; the full ranked plan is a paid feature. */
const FREE_VISIBLE = 1;

export function RecommendationsScreen() {
  const theme = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const { scans, latest } = useScans();
  const { has } = usePremium();

  const scanId = route.params?.scanId;
  const scan = useMemo(
    () => (scanId != null ? scans.find((item) => item.id === scanId) ?? null : latest),
    [scanId, scans, latest],
  );

  if (!scan) {
    return (
      <EmptyState
        icon="bulb-outline"
        title={t.home.emptyTitle}
        body={t.home.emptyBody}
        actionLabel={t.home.scanCta}
        onAction={() => navigation.navigate('Scan')}
        showHeader
        headerTitle={t.recommendations.title}
      />
    );
  }

  const unlocked = has('aiRecommendations');
  const items = scan.result.recommendations;
  const visible = unlocked ? items : items.slice(0, FREE_VISIBLE);
  const hidden = items.length - visible.length;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScreenHeader title={t.recommendations.title} />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.huge,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="callout" tone="secondary" style={{ marginTop: theme.spacing.xs }}>
          {t.recommendations.subtitle}
        </Text>

        {visible.map((item, index) => {
          const copy = t.recommendations.items[item.id];
          return (
            <Card key={item.id} style={{ marginTop: theme.spacing.md }}>
              <View style={styles.row}>
                <View style={[styles.rank, { backgroundColor: theme.colors.accentSoft }]}>
                  <Text variant="calloutMedium" tone="accent">
                    {index + 1}
                  </Text>
                </View>
                <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
                  <View style={styles.titleRow}>
                    <Ionicons
                      name={ICONS[item.id] ?? 'bulb-outline'}
                      size={16}
                      color={theme.colors.accent}
                    />
                    <Text variant="bodyMedium" style={{ marginLeft: 6, flex: 1 }}>
                      {copy.title}
                    </Text>
                  </View>
                  <Text variant="callout" tone="secondary" style={{ marginTop: theme.spacing.xs }}>
                    {copy.body}
                  </Text>
                </View>
              </View>
            </Card>
          );
        })}

        {hidden > 0 ? (
          <Card style={{ marginTop: theme.spacing.md, alignItems: 'center' }}>
            <View style={[styles.lock, { backgroundColor: theme.colors.accentSoft }]}>
              <Ionicons name="lock-closed" size={20} color={theme.colors.accent} />
            </View>
            <Text variant="bodyMedium" align="center" style={{ marginTop: theme.spacing.md }}>
              {t.premium.lockedTitle}
            </Text>
            <Text variant="callout" tone="secondary" align="center" style={{ marginTop: 4 }}>
              {t.premium.lockedBody}
            </Text>
            <Button
              label={t.premium.cta}
              onPress={() => navigation.navigate('Paywall', { feature: 'aiRecommendations' })}
              style={{ marginTop: theme.spacing.lg }}
            />
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  rank: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  lock: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
