import React, { useCallback } from 'react';
import { Alert, Platform, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { ListRow } from '../components/ListRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n, type LocaleCode } from '../i18n';
import { useProfile } from '../features/profile/ProfileProvider';
import { useScans } from '../features/scans/ScansProvider';
import { usePremium } from '../features/premium/PremiumProvider';
import type { RootStackParamList } from '../navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

/** Endonyms on purpose: each language must be findable in its own script. */
const LANGUAGE_OPTIONS: { key: LocaleCode; label: string }[] = [
  { key: 'ru', label: 'Русский' },
  { key: 'kk', label: 'Қазақша' },
  { key: 'en', label: 'English' },
];

export function ProfileScreen() {
  const theme = useTheme();
  const { t, locale, setLocale } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Navigation>();
  const { profile } = useProfile();
  const { scans, removeAll } = useScans();
  const { isPremium, storeConfigured, setLocalOverride } = usePremium();

  const exportScans = useCallback(async () => {
    if (scans.length === 0) return;

    // Written to a file and handed to the share sheet rather than pasted into a
    // message body: a few dozen scans is far more JSON than any messaging app
    // will carry as text, and a .json attachment is what another tool can read.
    const payload = JSON.stringify(
      scans.map(({ result, ...summary }) => ({
        ...summary,
        // The raw keypoints are large and mean nothing outside the pipeline.
        quality: result.quality,
        recommendations: result.recommendations.map((item) => item.id),
      })),
      null,
      2,
    );

    try {
      const file = new File(Paths.cache, 'prime-ai-scans.json');
      if (file.exists) file.delete();
      file.create();
      file.write(payload);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: t.profile.exportData,
        });
      } else {
        await Share.share({ message: payload });
      }
    } catch {
      Alert.alert(t.profile.exportData, t.errors.unknown, [{ text: t.common.close }]);
    }
  }, [scans, t]);

  const confirmDeleteAll = useCallback(() => {
    Alert.alert(t.profile.deleteAll, t.profile.deleteAllConfirm, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.profile.deleteAll, style: 'destructive', onPress: () => void removeAll() },
    ]);
  }, [removeAll, t]);

  const summary = [
    profile.name || t.profile.name,
    profile.sex === 'male' ? t.profile.male : t.profile.female,
    profile.heightCm ? `${profile.heightCm} ${t.common.cm}` : null,
    profile.weightKg ? `${profile.weightKg} kg` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScreenHeader title={t.profile.title} showBack={false} />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.huge,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Card
          style={{ marginTop: theme.spacing.md }}
          onPress={() => navigation.navigate('EditProfile')}
          accessibilityLabel={t.profile.personal}
        >
          <View style={styles.identityRow}>
            <View style={[styles.avatar, { backgroundColor: theme.colors.accentSoft }]}>
              <Ionicons name="person" size={24} color={theme.colors.accent} />
            </View>
            <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
              <Text variant="bodyMedium">{profile.name || t.common.appName}</Text>
              <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
                {summary}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textTertiary} />
          </View>
        </Card>

        <SectionLabel>{t.profile.subscription}</SectionLabel>
        <Card padded={false}>
          <ListRow
            icon="star-outline"
            title={isPremium ? t.premium.badge : t.premium.free}
            subtitle={isPremium ? undefined : t.premium.subtitle}
            onPress={() => navigation.navigate('Paywall')}
            showChevron
          />
          {!storeConfigured ? (
            <ListRow
              icon="construct-outline"
              title={t.premium.badge}
              subtitle={t.premium.notConfigured}
              right={
                <Switch
                  value={isPremium}
                  onValueChange={(value) => void setLocalOverride(value)}
                  trackColor={{ true: theme.colors.accent, false: theme.colors.track }}
                  thumbColor={Platform.OS === 'android' ? theme.colors.surface : undefined}
                />
              }
              isLast
            />
          ) : null}
        </Card>

        <SectionLabel>{t.profile.language}</SectionLabel>
        <Card>
          <SegmentedControl
            options={LANGUAGE_OPTIONS}
            selected={locale}
            onSelect={setLocale}
            scrollable={false}
          />
        </Card>

        <SectionLabel>{t.profile.dataSection}</SectionLabel>
        <Card padded={false}>
          <ListRow
            icon="download-outline"
            title={t.profile.exportData}
            subtitle={`${scans.length}`}
            onPress={exportScans}
            showChevron
          />
          <ListRow
            icon="trash-outline"
            title={t.profile.deleteAll}
            onPress={confirmDeleteAll}
            destructive
            isLast
          />
        </Card>

        <SectionLabel>{t.profile.about}</SectionLabel>
        <Card>
          <View style={styles.privacyRow}>
            <Ionicons name="lock-closed-outline" size={18} color={theme.colors.accent} />
            <Text variant="calloutMedium" style={{ marginLeft: 8 }}>
              {t.profile.privacy}
            </Text>
          </View>
          <Text variant="callout" tone="secondary" style={{ marginTop: theme.spacing.sm }}>
            {t.profile.privacyBody}
          </Text>
          <Text variant="caption" tone="tertiary" style={{ marginTop: theme.spacing.md }}>
            {t.profile.version} {Constants.expoConfig?.version ?? '1.0.0'}
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <Text
      variant="caption"
      tone="tertiary"
      style={{ marginTop: theme.spacing.xxl, marginBottom: theme.spacing.sm, marginLeft: theme.spacing.xs }}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  identityRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  privacyRow: { flexDirection: 'row', alignItems: 'center' },
});
