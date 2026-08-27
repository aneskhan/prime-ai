import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { ScreenHeader } from '../components/ScreenHeader';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { FREE_SCANS_PER_MONTH, usePremium } from '../features/premium/PremiumProvider';

export function PaywallScreen() {
  const theme = useTheme();
  const { t, tag } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { isPremium, expiresAt, purchase, restore, storeConfigured, priceString } = usePremium();

  const [busy, setBusy] = useState(false);

  // Leaves the paywall only when the entitlement actually became active; a
  // dismissed payment sheet keeps the user here, a store error is surfaced.
  const run = async (action: () => Promise<boolean>) => {
    setBusy(true);
    try {
      const unlocked = await action();
      if (unlocked && navigation.canGoBack()) navigation.goBack();
    } catch (error) {
      const message =
        (error as Error).message === 'storeNotReady'
          ? t.premium.storeNotReady
          : t.errors.unknown;
      Alert.alert(t.premium.title, message, [{ text: t.common.close }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScreenHeader title={t.premium.title} />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.huge,
        }}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[theme.colors.accent, theme.scheme === 'dark' ? '#0F7C31' : '#0F7C31']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { borderRadius: theme.radii.xl, marginTop: theme.spacing.md }]}
        >
          <View style={styles.heroBadge}>
            <Ionicons name="star" size={14} color="#FFFFFF" />
            <Text variant="caption" color="#FFFFFF" style={{ marginLeft: 4 }}>
              {t.premium.badge}
            </Text>
          </View>
          <Text variant="title2" color="#FFFFFF" style={{ marginTop: theme.spacing.md }}>
            {t.premium.title}
          </Text>
          <Text variant="callout" color="rgba(255,255,255,0.86)" style={{ marginTop: 4 }}>
            {t.premium.subtitle}
          </Text>
        </LinearGradient>

        {isPremium ? (
          <Card style={{ marginTop: theme.spacing.md }}>
            <View style={styles.activeRow}>
              <Ionicons name="checkmark-circle" size={20} color={theme.colors.accent} />
              <Text variant="bodyMedium" style={{ marginLeft: 8 }}>
                {t.premium.badge}
              </Text>
            </View>
            {expiresAt ? (
              <Text variant="callout" tone="secondary" style={{ marginTop: 4 }}>
                {t.premium.activeUntil(new Intl.DateTimeFormat(tag).format(new Date(expiresAt)))}
              </Text>
            ) : null}
          </Card>
        ) : null}

        <View style={styles.plans}>
          <PlanCard
            title={t.premium.free}
            features={[
              ...t.premium.freeFeatures,
              t.premium.scanLimitBody(FREE_SCANS_PER_MONTH),
            ]}
            highlighted={false}
          />
          <PlanCard title={t.premium.badge} features={[...t.premium.premiumFeatures]} highlighted />
        </View>

        {!storeConfigured ? (
          <Card style={{ marginTop: theme.spacing.md, backgroundColor: theme.colors.surfaceSunken }}>
            <View style={styles.activeRow}>
              <Ionicons name="information-circle-outline" size={18} color={theme.colors.warning} />
              <Text variant="calloutMedium" tone="warning" style={{ marginLeft: 6 }}>
                {t.premium.badge}
              </Text>
            </View>
            <Text variant="caption" tone="secondary" style={{ marginTop: 6 }}>
              {t.premium.notConfigured}
            </Text>
          </Card>
        ) : null}

        {!isPremium ? (
          <>
            <Button
              label={priceString ? `${t.premium.cta} · ${priceString}` : t.premium.cta}
              onPress={() => void run(purchase)}
              loading={busy}
              style={{ marginTop: theme.spacing.xl }}
            />
            <Button
              label={t.premium.restore}
              variant="ghost"
              onPress={() => void run(restore)}
              style={{ marginTop: theme.spacing.sm }}
            />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function PlanCard({
  title,
  features,
  highlighted,
}: {
  title: string;
  features: string[];
  highlighted: boolean;
}) {
  const theme = useTheme();
  return (
    <Card
      style={[
        styles.plan,
        highlighted
          ? { borderWidth: 1.5, borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft }
          : null,
      ]}
    >
      <Text variant="bodyMedium" tone={highlighted ? 'accent' : 'primary'}>
        {title}
      </Text>
      {features.map((feature) => (
        <View key={feature} style={styles.featureRow}>
          <Ionicons
            name={highlighted ? 'checkmark-circle' : 'ellipse-outline'}
            size={15}
            color={highlighted ? theme.colors.accent : theme.colors.textTertiary}
          />
          <Text variant="caption" tone="secondary" style={{ flex: 1, marginLeft: 8 }}>
            {feature}
          </Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 20 },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  plans: { flexDirection: 'row', gap: 12, marginTop: 16 },
  plan: { flex: 1 },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 10 },
  activeRow: { flexDirection: 'row', alignItems: 'center' },
});
