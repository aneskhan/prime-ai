import React from 'react';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';

/**
 * Stylised front-facing figure used as the canvas for proportion overlays.
 *
 * The pose drawn here is the A-pose the scan screen asks for — arms held clear
 * of the torso — so the illustration doubles as the instruction.
 */

export const FIGURE_VIEWBOX = { width: 120, height: 300 } as const;

/** Anatomical rows in viewBox units, shared by the overlays below. */
export const FIGURE_ROWS = {
  shoulders: 64,
  chest: 96,
  waist: 140,
  hips: 176,
} as const;

/** Half-widths of the torso at each row, so callers can place callouts. */
export const FIGURE_HALF_WIDTH = {
  shoulders: 27,
  chest: 22,
  waist: 16,
  hips: 21,
} as const;

const TORSO_PATH =
  'M 34 60 C 32 64 32 67 33 71 L 39 108 L 44 140 L 39 174 L 44 188 L 76 188 ' +
  'L 81 174 L 76 140 L 81 108 L 87 71 C 88 67 88 64 86 60 Z';

const LEG_LEFT = 'M 44 188 L 40 240 L 44 292 L 56 292 L 57 240 L 58 188 Z';
const LEG_RIGHT = 'M 62 188 L 63 240 L 64 292 L 76 292 L 80 240 L 76 188 Z';

const ARM_LEFT = 'M 33 68 L 23 120 L 21 170 L 29 172 L 34 122 L 41 76 Z';
const ARM_RIGHT = 'M 87 68 L 97 120 L 99 170 L 91 172 L 86 122 L 79 76 Z';

export interface BodyFigureProps {
  size?: number;
  /** Draws the shoulder → waist V-taper triangle over the figure. */
  showTaper?: boolean;
  /** Draws horizontal measurement rules at the four sites. */
  showSites?: boolean;
  /** Site labels, e.g. `{ shoulders: '124 см' }`. Requires `showSites`. */
  siteLabels?: Partial<Record<keyof typeof FIGURE_ROWS, string>>;
  tint?: string;
}

export function BodyFigure({
  size = 160,
  showTaper = false,
  showSites = false,
  siteLabels,
  tint,
}: BodyFigureProps) {
  const theme = useTheme();
  const accent = tint ?? theme.colors.accent;
  const fill = theme.scheme === 'dark' ? '#2A3547' : '#DCE1E8';

  const height = size;
  const width = (size * FIGURE_VIEWBOX.width) / FIGURE_VIEWBOX.height;

  const taperPoints = [
    `${60 - FIGURE_HALF_WIDTH.shoulders},${FIGURE_ROWS.shoulders}`,
    `${60 + FIGURE_HALF_WIDTH.shoulders},${FIGURE_ROWS.shoulders}`,
    `60,${FIGURE_ROWS.waist + 22}`,
  ].join(' ');

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${FIGURE_VIEWBOX.width} ${FIGURE_VIEWBOX.height}`}
    >
      <G>
        <Circle cx={60} cy={30} r={16} fill={fill} />
        <Rect x={54} y={42} width={12} height={20} rx={4} fill={fill} />
        <Path d={TORSO_PATH} fill={fill} />
        <Path d={LEG_LEFT} fill={fill} />
        <Path d={LEG_RIGHT} fill={fill} />
        <Path d={ARM_LEFT} fill={fill} />
        <Path d={ARM_RIGHT} fill={fill} />
      </G>

      {showSites
        ? (Object.keys(FIGURE_ROWS) as Array<keyof typeof FIGURE_ROWS>).map((site) => {
            const y = FIGURE_ROWS[site];
            const half = FIGURE_HALF_WIDTH[site] + 6;
            const label = siteLabels?.[site];
            return (
              <G key={site}>
                <Line
                  x1={60 - half}
                  y1={y}
                  x2={60 + half}
                  y2={y}
                  stroke={accent}
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
                <Circle cx={60 - half} cy={y} r={2.6} fill={accent} />
                <Circle cx={60 + half} cy={y} r={2.6} fill={accent} />
                {label ? (
                  <SvgText
                    x={60}
                    y={y - 5}
                    fontSize={10}
                    fontWeight="600"
                    fill={theme.colors.text}
                    textAnchor="middle"
                  >
                    {label}
                  </SvgText>
                ) : null}
              </G>
            );
          })
        : null}

      {showTaper ? (
        <G>
          <Polygon
            points={taperPoints}
            fill={accent}
            fillOpacity={0.16}
            stroke={accent}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Circle cx={60 - FIGURE_HALF_WIDTH.shoulders} cy={FIGURE_ROWS.shoulders} r={3.4} fill={accent} />
          <Circle cx={60 + FIGURE_HALF_WIDTH.shoulders} cy={FIGURE_ROWS.shoulders} r={3.4} fill={accent} />
          <Circle cx={60} cy={FIGURE_ROWS.waist + 22} r={3.4} fill={accent} />
        </G>
      ) : null}
    </Svg>
  );
}
