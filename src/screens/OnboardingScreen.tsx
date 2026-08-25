import React, { useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { BodyFigure } from '../components/BodyFigure';
import { SegmentedControl } from '../components/SegmentedControl';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n, type LocaleCode } from '../i18n';
import { useProfile } from '../features/profile/ProfileProvider';
import { loadBackends } from '../features/analysis/runtime';
import type { RootStackParamList } from '../navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

const ICONS: Array<keyof typeof Ionicons.glyphMap> = [
  'scale-outline',
  'scan-outline',
  'lock-closed-outline',
];

/** Short endonyms: the row shares space with the skip button on small phones. */
const LANGUAGE_OPTIONS: { key: LocaleCode; label: string }[] = [
  { key: 'ru', label: 'Рус' },
  { key: 'kk', label: 'Қаз' },
  { key: 'en', label: 'Eng' },
];

export function OnboardingScreen() {
  const theme = useTheme();
  const { t, locale, setLocale } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const navigation = useNavigation<Navigation>();
  const { update } = useProfile();

  const listRef = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);

  const slides = t.onboarding.slides;
  const isLast = index === slides.length - 1;

  const finish = async () => {
    // Start pulling the models into memory while the user fills in their height.
    void loadBackends().catch(() => undefined);
    await update({ onboardingCompleted: true });
    navigation.replace('EditProfile');
  };

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.colors.background,
        paddingTop: insets.top,
        paddingBottom: insets.bottom + theme.spacing.lg,
      }}
    >
      <View style={[styles.skipRow, { paddingLeft: theme.spacing.md }]}>
        <SegmentedControl
          options={LANGUAGE_OPTIONS}
          selected={locale}
          onSelect={setLocale}
          scrollable={false}
        />
        <Text
          variant="calloutMedium"
          tone="secondary"
          accessibilityRole="button"
          onPress={finish}
          style={{ padding: theme.spacing.md }}
        >
          {t.onboarding.skip}
        </Text>
      </View>

      <FlatList
        ref={listRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        keyExtractor={(item) => item.title}
        renderItem={({ item, index: slideIndex }) => (
          <View style={[styles.slide, { width, paddingHorizontal: theme.spacing.xxxl }]}>
            <View style={[styles.art, { backgroundColor: theme.colors.surface }]}>
              <BodyFigure size={170} showTaper={slideIndex === 1} />
            </View>
            <View style={[styles.badge, { backgroundColor: theme.colors.accentSoft }]}>
              <Ionicons name={ICONS[slideIndex]} size={20} color={theme.colors.accent} />
            </View>
            <Text variant="title1" align="center" style={{ marginTop: theme.spacing.lg }}>
              {item.title}
            </Text>
            <Text variant="body" tone="secondary" align="center" style={{ marginTop: theme.spacing.sm }}>
              {item.body}
            </Text>
          </View>
        )}
      />

      <View style={styles.dots}>
        {slides.map((slide, dotIndex) => (
          <View
            key={slide.title}
            style={[
              styles.dot,
              {
                backgroundColor: dotIndex === index ? theme.colors.accent : theme.colors.track,
                width: dotIndex === index ? 20 : 7,
              },
            ]}
          />
        ))}
      </View>

      <View style={{ paddingHorizontal: theme.spacing.xxl, marginTop: theme.spacing.lg }}>
        <Button
          label={isLast ? t.onboarding.start : t.common.next}
          onPress={() => {
            if (isLast) void finish();
            else listRef.current?.scrollToIndex({ index: index + 1, animated: true });
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skipRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  slide: { alignItems: 'center', justifyContent: 'center' },
  art: {
    width: 200,
    height: 220,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 },
  dot: { height: 7, borderRadius: 4 },
});
