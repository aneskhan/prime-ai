import React from 'react';
import { useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

export interface PoseGuideProps {
  color: string;
  /** Fraction of the screen height the outline should occupy. */
  fill?: number;
}

/**
 * Framing overlay drawn over the camera preview: a dashed human-body outline
 * in the A-pose the analysis needs — arms held clear of the torso. The user
 * lines their body up inside the outline.
 *
 * Live tracking would need a frame-processor pipeline; a static target is
 * cheaper and, for a self-timer capture metres away, easier to line up with.
 */

// Single closed contour in the 120×300 figure viewBox, mirrored around x = 60.
const BODY_OUTLINE =
  'M 48 52 ' +
  'C 38 54 28 56 24 62 ' + // neck → broad left shoulder
  'L 12 118 ' + // upper arm, held away from the torso
  'L 8 158 ' + // forearm
  'Q 7 168 13 169 Q 18 168 19 160 ' + // hand
  'L 24 120 ' + // inner forearm
  'Q 26 96 34 80 ' + // inner upper arm → armpit
  'Q 38 108 38 138 ' + // torso side → waist
  'Q 36 158 32 176 ' + // waist → hip
  'Q 28 210 31 240 ' + // thigh
  'L 34 282 ' + // shin
  'Q 34 290 42 290 Q 50 290 50 282 ' + // foot
  'L 53 240 ' +
  'Q 56 210 57 194 ' + // inner leg → crotch
  'L 63 194 ' +
  'Q 64 210 67 240 ' +
  'L 70 282 ' +
  'Q 70 290 78 290 Q 86 290 86 282 ' + // right foot
  'L 89 240 ' +
  'Q 92 210 88 176 ' +
  'Q 84 158 82 138 ' +
  'Q 82 108 86 80 ' +
  'Q 94 96 96 120 ' +
  'L 101 160 ' +
  'Q 102 168 107 169 Q 113 168 112 158 ' + // right hand
  'L 108 118 ' +
  'C 92 56 82 54 72 52 ' + // right shoulder → neck
  'Q 60 47 48 52 Z';

export function PoseGuide({ color, fill = 0.62 }: PoseGuideProps) {
  const { width, height } = useWindowDimensions();

  const guideHeight = height * fill;
  const guideWidth = (guideHeight * 120) / 300;
  const usableWidth = Math.min(guideWidth, width * 0.8);
  const finalHeight = (usableWidth * 300) / 120;

  return (
    <Svg width={usableWidth} height={finalHeight} viewBox="0 0 120 300" opacity={0.9}>
      {/* Centre line and floor line for framing. */}
      <Line x1={60} y1={12} x2={60} y2={292} stroke={color} strokeWidth={1} opacity={0.3} />
      <Line x1={24} y1={292} x2={96} y2={292} stroke={color} strokeWidth={2} opacity={0.6} />

      {/* Head. */}
      <Circle
        cx={60}
        cy={28}
        r={15}
        stroke={color}
        strokeWidth={1.8}
        fill="none"
        strokeDasharray="5 4"
      />

      {/* Body outline the user stands into. */}
      <Path
        d={BODY_OUTLINE}
        stroke={color}
        strokeWidth={1.8}
        fill={color}
        fillOpacity={0.07}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="5 4"
      />
    </Svg>
  );
}
