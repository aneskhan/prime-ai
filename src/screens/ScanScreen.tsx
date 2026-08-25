import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, type FlashMode } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { PoseGuide } from '../components/PoseGuide';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { useProfile } from '../features/profile/ProfileProvider';
import { useScans } from '../features/scans/ScansProvider';
import { FREE_SCANS_PER_MONTH, startOfMonth, usePremium } from '../features/premium/PremiumProvider';
import { loadBackends, runAnalysis, type AnalysisStage } from '../features/analysis/runtime';
import { AnalysisError } from '../features/analysis/types';
import type { RootStackParamList } from '../navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

const STAGE_INDEX: Record<AnalysisStage, number> = {
  loadingModels: 0,
  decoding: 1,
  analysing: 2,
  done: 3,
};

export function ScanScreen() {
  const theme = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Navigation>();

  const { subject } = useProfile();
  const { save, countSince } = useScans();
  const { isPremium } = usePremium();

  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState<FlashMode>('off');
  const [guideOpen, setGuideOpen] = useState(false);
  const [stage, setStage] = useState<AnalysisStage | null>(null);

  const busy = stage != null;

  // Warm the ~17 MB of weights while the user is still framing the shot, so the
  // shutter press is not the first thing that touches disk.
  useEffect(() => {
    void loadBackends().catch(() => undefined);
  }, []);

  const analyse = useCallback(
    async (photoUri: string) => {
      if (!subject) return;
      setStage('loadingModels');
      try {
        const result = await runAnalysis({ photoUri, subject, onStage: setStage });
        const record = await save(result);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.replace('Result', { scanId: record.id });
      } catch (error) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const message =
          error instanceof AnalysisError ? t.errors[error.code] : t.errors.unknown;
        Alert.alert(t.scan.title, message, [{ text: t.common.close }]);
      } finally {
        setStage(null);
      }
    },
    [subject, save, navigation, t],
  );

  const guardAndRun = useCallback(
    async (photoUri: string) => {
      if (!isPremium) {
        const used = await countSince(startOfMonth());
        if (used >= FREE_SCANS_PER_MONTH) {
          Alert.alert(t.premium.scanLimitTitle, t.premium.scanLimitBody(FREE_SCANS_PER_MONTH), [
            { text: t.common.cancel, style: 'cancel' },
            { text: t.premium.cta, onPress: () => navigation.navigate('Paywall') },
          ]);
          return;
        }
      }
      await analyse(photoUri);
    },
    [isPremium, countSince, analyse, navigation, t],
  );

  const capture = useCallback(async () => {
    if (busy || !cameraRef.current) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.9, skipProcessing: false });
    if (photo?.uri) await guardAndRun(photo.uri);
  }, [busy, guardAndRun]);

  const pickFromGallery = useCallback(async () => {
    if (busy) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsMultipleSelection: false,
    });
    const asset = result.assets?.[0];
    if (!result.canceled && asset) await guardAndRun(asset.uri);
  }, [busy, guardAndRun]);

  // Height is the scale reference; without it there is nothing to measure against.
  if (!subject) {
    return (
      <CenteredMessage
        icon="body-outline"
        title={t.scan.needProfileTitle}
        body={t.scan.needProfileBody}
        actionLabel={t.scan.needProfileCta}
        onAction={() => navigation.replace('EditProfile')}
      />
    );
  }

  if (!permission) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }

  if (!permission.granted) {
    const canAsk = permission.canAskAgain;
    return (
      <CenteredMessage
        icon="camera-outline"
        title={t.scan.permissionTitle}
        body={canAsk ? t.scan.permissionBody : t.scan.permissionDenied}
        actionLabel={canAsk ? t.scan.permissionCta : t.scan.openSettings}
        onAction={() => {
          if (canAsk) void requestPermission();
          else void Linking.openSettings();
        }}
        secondaryLabel={t.scan.fromGallery}
        onSecondary={pickFromGallery}
      />
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: '#000' }]}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        flash={flash}
        mode="picture"
        // The subject stands away from the phone, so the guidance must read at
        // arm's length; a mirrored preview would flip the A-pose instruction.
        mirror={false}
      />

      <View style={[StyleSheet.absoluteFill, styles.overlay]} pointerEvents="box-none">
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16 }} pointerEvents="box-none">
          <View style={styles.topBar} pointerEvents="box-none">
            <IconButton icon="chevron-back" onPress={() => navigation.goBack()} label={t.common.back} />
            <Text variant="bodyMedium" color="#FFFFFF">
              {t.scan.title}
            </Text>
            <IconButton
              icon="information-circle-outline"
              onPress={() => setGuideOpen((open) => !open)}
              label={t.scan.instructions}
            />
          </View>

          <View style={[styles.hint, { backgroundColor: 'rgba(255,255,255,0.92)' }]}>
            <Text variant="calloutMedium" align="center" color="#0B1220">
              {t.scan.guideTitle}
            </Text>
            <Text variant="caption" align="center" color="#4B5563" style={{ marginTop: 2 }}>
              {t.scan.guideBody}
            </Text>
          </View>
        </View>

        <View style={styles.guideArea} pointerEvents="none">
          <PoseGuide color={theme.colors.accent} />
        </View>

        <View style={{ paddingBottom: insets.bottom + 20, paddingHorizontal: 24 }} pointerEvents="box-none">
          {guideOpen ? (
            <Card style={{ marginBottom: 16 }}>
              <Text variant="bodyMedium">{t.scan.instructions}</Text>
              <ScrollView style={{ maxHeight: 190 }} showsVerticalScrollIndicator={false}>
                {t.scan.instructionsList.map((line, index) => (
                  <View key={line} style={styles.instructionRow}>
                    <View style={[styles.bullet, { backgroundColor: theme.colors.accentSoft }]}>
                      <Text variant="caption" tone="accent">
                        {index + 1}
                      </Text>
                    </View>
                    <Text variant="callout" tone="secondary" style={{ flex: 1 }}>
                      {line}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </Card>
          ) : null}

          <View style={styles.controls} pointerEvents="box-none">
            <IconButton icon="images-outline" onPress={pickFromGallery} label={t.scan.fromGallery} />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.scan.title}
              accessibilityState={{ busy }}
              onPress={capture}
              disabled={busy}
              style={({ pressed }) => [
                styles.shutter,
                { borderColor: theme.colors.accent },
                pressed && Platform.OS === 'ios' ? { opacity: 0.8 } : null,
              ]}
            >
              {busy ? (
                <ActivityIndicator color={theme.colors.accent} />
              ) : (
                <View style={styles.shutterInner} />
              )}
            </Pressable>

            <IconButton
              icon={flash === 'off' ? 'flash-off-outline' : 'flash-outline'}
              onPress={() => setFlash((mode) => (mode === 'off' ? 'on' : 'off'))}
              label="Flash"
            />
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => setGuideOpen((open) => !open)}
            style={[styles.guideToggle, { backgroundColor: 'rgba(255,255,255,0.92)' }]}
          >
            <Text variant="calloutMedium" color="#0B1220">
              {t.scan.instructions}
            </Text>
            <Ionicons name={guideOpen ? 'chevron-down' : 'chevron-up'} size={16} color="#0B1220" />
          </Pressable>
        </View>
      </View>

      {busy ? (
        <View style={[StyleSheet.absoluteFill, styles.busy, { backgroundColor: theme.colors.scrim }]}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <Text variant="title3" color="#FFFFFF" style={{ marginTop: 16 }}>
            {t.scan.analysing}
          </Text>
          <Text variant="callout" color="rgba(255,255,255,0.75)" style={{ marginTop: 4 }}>
            {t.scan.analysingSteps[Math.min(STAGE_INDEX[stage], t.scan.analysingSteps.length - 1)]}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function IconButton({
  icon,
  onPress,
  label,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: true, radius: 24 }}
      style={({ pressed }) => [
        styles.iconButton,
        pressed && Platform.OS === 'ios' ? { opacity: 0.6 } : null,
      ]}
      hitSlop={12}
    >
      <Ionicons name={icon} size={22} color="#FFFFFF" />
    </Pressable>
  );
}

function CenteredMessage({
  icon,
  title,
  body,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.center,
        {
          backgroundColor: theme.colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View style={[styles.messageIcon, { backgroundColor: theme.colors.accentSoft }]}>
        <Ionicons name={icon} size={28} color={theme.colors.accent} />
      </View>
      <Text variant="title2" align="center" style={{ marginTop: 20 }}>
        {title}
      </Text>
      <Text variant="callout" tone="secondary" align="center" style={{ marginTop: 8 }}>
        {body}
      </Text>
      <Button label={actionLabel} onPress={onAction} style={{ marginTop: 24 }} />
      {secondaryLabel && onSecondary ? (
        <Button
          label={secondaryLabel}
          onPress={onSecondary}
          variant="ghost"
          style={{ marginTop: 8 }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlay: { justifyContent: 'space-between' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hint: { marginTop: 12, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  guideArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  shutter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#FFFFFF' },
  guideToggle: {
    marginTop: 16,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  busy: { alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  messageIcon: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  instructionRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 10, gap: 10 },
  bullet: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
