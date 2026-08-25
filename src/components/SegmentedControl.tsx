import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface SegmentedOption<T extends string> {
  key: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  selected: T;
  onSelect: (key: T) => void;
  style?: StyleProp<ViewStyle>;
  /** Lets the row scroll when the labels do not fit, instead of truncating. */
  scrollable?: boolean;
}

export function SegmentedControl<T extends string>({
  options,
  selected,
  onSelect,
  style,
  scrollable = true,
}: SegmentedControlProps<T>) {
  const theme = useTheme();

  const items = options.map((option) => {
    const active = option.key === selected;
    return (
      <Pressable
        key={option.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => onSelect(option.key)}
        android_ripple={{ color: theme.colors.accentSoft }}
        style={({ pressed }) => [
          styles.item,
          {
            backgroundColor: active ? theme.colors.surface : 'transparent',
            borderRadius: theme.radii.sm,
          },
          active ? theme.elevation(1) : null,
          pressed && Platform.OS === 'ios' && !active ? { opacity: 0.6 } : null,
        ]}
      >
        <Text variant="calloutMedium" tone={active ? 'primary' : 'secondary'} numberOfLines={1}>
          {option.label}
        </Text>
      </Pressable>
    );
  });

  const container: StyleProp<ViewStyle> = [
    styles.container,
    { backgroundColor: theme.colors.surfaceSunken, borderRadius: theme.radii.md },
    style,
  ];

  if (!scrollable) return <View style={container}>{items}</View>;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={container}
      // Without this the row collapses to its content and loses the track.
      style={{ flexGrow: 0 }}
    >
      {items}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', padding: 4, gap: 4 },
  item: { paddingVertical: 8, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
});
