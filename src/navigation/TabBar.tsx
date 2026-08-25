import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import type { TabParamList } from './types';

const ICONS: Record<keyof TabParamList, keyof typeof Ionicons.glyphMap> = {
  Home: 'home',
  Analysis: 'pulse',
  ScanTab: 'camera',
  Progress: 'bar-chart',
  Profile: 'person',
};

const FAB_SIZE = 58;

/**
 * Custom tab bar: five destinations with the scan action raised into a floating
 * button, as in the product design. The centre item is not a real tab — its
 * press is intercepted in the navigator and pushed as a full-screen flow.
 */
export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  // Android navigation bars can be gesture-only (inset 0), where a flat bar
  // would sit hard against the screen edge.
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          paddingBottom: bottomInset,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const name = route.name as keyof TabParamList;
        const label = options.title ?? route.name;
        const isScan = name === 'ScanTab';

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (focused || event.defaultPrevented) return;
          navigation.navigate(route.name);
        };

        if (isScan) {
          return (
            <View key={route.key} style={styles.item}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  onPress();
                }}
                android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: true, radius: FAB_SIZE / 2 }}
                style={({ pressed }) => [
                  styles.fab,
                  {
                    backgroundColor: theme.colors.accent,
                    borderColor: theme.colors.surface,
                  },
                  theme.elevation(2, theme.colors.accent),
                  pressed && Platform.OS === 'ios' ? { opacity: 0.85 } : null,
                ]}
              >
                <Ionicons name="camera" size={26} color={theme.colors.onAccent} />
              </Pressable>
            </View>
          );
        }

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={onPress}
            android_ripple={{ color: theme.colors.accentSoft, borderless: true, radius: 32 }}
            style={styles.item}
          >
            <Ionicons
              name={focused ? ICONS[name] : (`${ICONS[name]}-outline` as keyof typeof Ionicons.glyphMap)}
              size={22}
              color={focused ? theme.colors.accent : theme.colors.textTertiary}
            />
            <Text
              variant="caption"
              tone={focused ? 'accent' : 'tertiary'}
              style={styles.label}
              numberOfLines={1}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    minHeight: 52,
  },
  label: { marginTop: 3 },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    // Lifts the button above the bar without changing the bar height.
    marginTop: -26,
  },
});
