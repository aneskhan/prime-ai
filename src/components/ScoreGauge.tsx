import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface ScoreGaugeProps {
  /** 0..10. */
  score: number;
  size?: number;
  /** Draws the 0 and 10 end labels beneath the arc. */
  showScale?: boolean;
}

const START_ANGLE = -200;
const END_ANGLE = 20;
const MAX_SCORE = 10;

function polar(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, radius: number, from: number, to: number) {
  const start = polar(cx, cy, radius, from);
  const end = polar(cx, cy, radius, to);
  const largeArc = Math.abs(to - from) > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

/**
 * The Prime Score dial. A needle rather than a filled ring, because the score is
 * a position on a fixed 0–10 scale rather than a proportion of something.
 */
export function ScoreGauge({ score, size = 132, showScale = true }: ScoreGaugeProps) {
  const theme = useTheme();

  const clamped = Math.max(0, Math.min(MAX_SCORE, score));
  const stroke = size * 0.1;
  const radius = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const angle = START_ANGLE + (clamped / MAX_SCORE) * (END_ANGLE - START_ANGLE);

  const needle = polar(cx, cy, radius - stroke * 0.55, angle);
  const height = size * 0.66;

  return (
    <View accessibilityRole="image" accessibilityLabel={`Prime Score ${clamped.toFixed(1)} из 10`}>
      <Svg width={size} height={height} viewBox={`0 0 ${size} ${height}`}>
        <Defs>
          <LinearGradient id="gaugeFill" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={theme.colors.accent} stopOpacity={0.55} />
            <Stop offset="1" stopColor={theme.colors.accent} stopOpacity={1} />
          </LinearGradient>
        </Defs>

        <G>
          <Path
            d={arcPath(cx, cy, radius, START_ANGLE, END_ANGLE)}
            stroke={theme.colors.track}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={arcPath(cx, cy, radius, START_ANGLE, angle)}
            stroke="url(#gaugeFill)"
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={`M ${cx} ${cy} L ${needle.x} ${needle.y}`}
            stroke={theme.colors.text}
            strokeWidth={Math.max(2, size * 0.018)}
            strokeLinecap="round"
          />
          <Circle cx={cx} cy={cy} r={size * 0.045} fill={theme.colors.text} />
        </G>
      </Svg>

      {showScale ? (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginTop: -theme.spacing.sm,
            paddingHorizontal: stroke / 2,
          }}
        >
          <Text variant="caption" tone="tertiary">
            0
          </Text>
          <Text variant="caption" tone="tertiary">
            {MAX_SCORE}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
