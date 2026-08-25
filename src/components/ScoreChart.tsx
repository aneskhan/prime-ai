import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop, Line as SvgLine } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface ScorePoint {
  createdAt: number;
  primeScore: number;
}

export interface ScoreChartProps {
  points: ScorePoint[];
  height?: number;
  width: number;
  /** Locale tag for the x-axis date labels. */
  localeTag: string;
  /** Draws the value above each point, as in the design. */
  showValues?: boolean;
}

const PADDING = { top: 26, right: 16, bottom: 24, left: 16 };

/**
 * Prime Score over time.
 *
 * The y-axis is windowed around the data rather than pinned to 0–10: a user
 * moving from 6.2 to 7.4 should see a visible climb, not a flat line near the
 * middle of a fixed scale.
 */
export function ScoreChart({
  points,
  width,
  height = 180,
  localeTag,
  showValues = true,
}: ScoreChartProps) {
  const theme = useTheme();

  const geometry = useMemo(() => {
    if (points.length === 0) return null;

    const plotWidth = Math.max(1, width - PADDING.left - PADDING.right);
    const plotHeight = Math.max(1, height - PADDING.top - PADDING.bottom);

    const values = points.map((p) => p.primeScore);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    // Keep at least a 1.0 window so a flat series does not become a divide-by-zero
    // or a line jittering on rounding noise.
    const span = Math.max(1, rawMax - rawMin);
    const min = Math.max(0, rawMin - span * 0.35);
    const max = Math.min(10, rawMax + span * 0.35);
    const range = Math.max(0.1, max - min);

    const coords = points.map((point, index) => ({
      ...point,
      x:
        PADDING.left +
        (points.length === 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth),
      y: PADDING.top + plotHeight - ((point.primeScore - min) / range) * plotHeight,
    }));

    const line = coords
      .map((c, index) => `${index === 0 ? 'M' : 'L'} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
      .join(' ');

    const baseline = PADDING.top + plotHeight;
    const area = `${line} L ${coords[coords.length - 1].x.toFixed(2)} ${baseline} L ${coords[0].x.toFixed(2)} ${baseline} Z`;

    return { coords, line, area, baseline, plotHeight };
  }, [points, width, height]);

  if (!geometry) return null;

  const dateFormat = new Intl.DateTimeFormat(localeTag, { day: 'numeric', month: 'short' });

  return (
    <View>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.colors.accent} stopOpacity={0.22} />
            <Stop offset="1" stopColor={theme.colors.accent} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {geometry.coords.map((c) => (
          <SvgLine
            key={`grid-${c.createdAt}`}
            x1={c.x}
            y1={PADDING.top - 6}
            x2={c.x}
            y2={geometry.baseline}
            stroke={theme.colors.border}
            strokeWidth={1}
          />
        ))}

        {points.length > 1 ? <Path d={geometry.area} fill="url(#areaFill)" /> : null}

        <Path
          d={geometry.line}
          stroke={theme.colors.accent}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {geometry.coords.map((c) => (
          <Circle
            key={`dot-${c.createdAt}`}
            cx={c.x}
            cy={c.y}
            r={4.5}
            fill={theme.colors.surface}
            stroke={theme.colors.accent}
            strokeWidth={2.5}
          />
        ))}
      </Svg>

      {showValues ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height }} pointerEvents="none">
          {geometry.coords.map((c) => (
            <Text
              key={`value-${c.createdAt}`}
              variant="calloutMedium"
              style={{ position: 'absolute', left: c.x - 20, top: Math.max(0, c.y - 24), width: 40 }}
              align="center"
            >
              {c.primeScore.toFixed(1)}
            </Text>
          ))}
        </View>
      ) : null}

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }} pointerEvents="none">
        {geometry.coords.map((c) => (
          <Text
            key={`label-${c.createdAt}`}
            variant="caption"
            tone="tertiary"
            style={{ position: 'absolute', left: c.x - 28, width: 56 }}
            align="center"
            numberOfLines={1}
          >
            {dateFormat.format(new Date(c.createdAt))}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Compact trend line for the home card, with no axes or labels. */
export function Sparkline({
  points,
  width = 72,
  height = 24,
  color,
}: {
  points: number[];
  width?: number;
  height?: number;
  color?: string;
}) {
  const theme = useTheme();
  if (points.length < 2) return null;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(0.1, max - min);

  const path = points
    .map((value, index) => {
      const x = (index / (points.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');

  return (
    <Svg width={width} height={height}>
      <Path
        d={path}
        stroke={color ?? theme.colors.accent}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
