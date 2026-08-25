import React from 'react';
import { useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

export interface PoseGuideProps {
  color: string;
  /** Fraction of the screen height the outline should occupy. */
  fill?: number;
}

/**
 * Framing outline drawn over the camera preview.
 *
 * It shows the A-pose the analysis needs — arms held clear of the torso — with
 * a marked centre line and floor line. Live skeleton tracking would need a
 * frame-processor pipeline; a static target is both cheaper and, for a
 * self-timer-style capture where the user is metres from the phone, easier to
 * line up against.
 */
export function PoseGuide({ color, fill = 0.72 }: PoseGuideProps) {
  const { width, height } = useWindowDimensions();

  const guideHeight = height * fill;
  const guideWidth = (guideHeight * 120) / 300;
  const usableWidth = Math.min(guideWidth, width * 0.8);
  const finalHeight = (usableWidth * 300) / 120;

  return (
    <Svg width={usableWidth} height={finalHeight} viewBox="0 0 120 300" opacity={0.85}>
      <Circle cx={60} cy={30} r={16} stroke={color} strokeWidth={2} fill="none" strokeDasharray="5 4" />

      {/* Torso and legs */}
      <Path
        d={
          'M 34 60 C 32 64 32 67 33 71 L 39 108 L 44 140 L 39 174 L 42 240 L 45 292 ' +
          'M 86 60 C 88 64 88 67 87 71 L 81 108 L 76 140 L 81 174 L 78 240 L 75 292'
        }
        stroke={color}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        strokeDasharray="6 5"
      />

      {/* Arms, held away from the body */}
      <Path
        d="M 34 66 L 24 120 L 22 170 M 86 66 L 96 120 L 98 170"
        stroke={color}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        strokeDasharray="6 5"
      />

      {/* Shoulder rule and centre line */}
      <Line x1={30} y1={62} x2={90} y2={62} stroke={color} strokeWidth={1.5} opacity={0.7} />
      <Line x1={60} y1={16} x2={60} y2={292} stroke={color} strokeWidth={1} opacity={0.35} />
      <Line x1={26} y1={292} x2={94} y2={292} stroke={color} strokeWidth={2} opacity={0.7} />
    </Svg>
  );
}
