/**
 * YOLOv8-pose output decoding.
 *
 * The exported graph produces a single [1, 56, 8400] tensor laid out
 * channel-major: 4 box values (cx, cy, w, h), 1 person score, then 17 triplets
 * of (x, y, score). All coordinates are in letterboxed model space.
 */

import { KEYPOINT_NAMES, type Keypoints, type PersonDetection } from './types';
import { unletterbox, type LetterboxInfo } from './preprocess';

const BOX_CHANNELS = 4;
const SCORE_CHANNEL = 4;
const KEYPOINT_CHANNEL_OFFSET = 5;
const KEYPOINT_COUNT = 17;

export interface DecodePoseOptions {
  /** Minimum person score to accept a detection. */
  minScore?: number;
  /** Number of anchor predictions, i.e. the last dimension of the tensor. */
  anchors: number;
}

/**
 * Picks the single highest-scoring person. The product is a self-scan of one
 * subject, so full NMS over multiple people is unnecessary — but we do reject
 * frames where the best detection is weak rather than silently analysing noise.
 */
export function decodePose(
  output: Float32Array,
  info: LetterboxInfo,
  options: DecodePoseOptions,
): PersonDetection | null {
  const { anchors, minScore = 0.5 } = options;

  let bestIndex = -1;
  let bestScore = minScore;
  const scoreRow = SCORE_CHANNEL * anchors;
  for (let a = 0; a < anchors; a += 1) {
    const score = output[scoreRow + a];
    if (score > bestScore) {
      bestScore = score;
      bestIndex = a;
    }
  }
  if (bestIndex < 0) return null;

  const at = (channel: number) => output[channel * anchors + bestIndex];

  const cx = at(0);
  const cy = at(1);
  const bw = at(2);
  const bh = at(3);
  const topLeft = unletterbox(cx - bw / 2, cy - bh / 2, info);
  const bottomRight = unletterbox(cx + bw / 2, cy + bh / 2, info);

  const keypoints = {} as Keypoints;
  for (let k = 0; k < KEYPOINT_COUNT; k += 1) {
    const base = KEYPOINT_CHANNEL_OFFSET + k * 3;
    const point = unletterbox(at(base), at(base + 1), info);
    keypoints[KEYPOINT_NAMES[k]] = {
      x: point.x,
      y: point.y,
      score: at(base + 2),
    };
  }

  return {
    score: bestScore,
    box: {
      x: topLeft.x,
      y: topLeft.y,
      width: bottomRight.x - topLeft.x,
      height: bottomRight.y - topLeft.y,
    },
    keypoints,
  };
}

/** Mean confidence over the keypoints that matter for proportion measurement. */
export function torsoConfidence(keypoints: Keypoints): number {
  const names = ['leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'] as const;
  return names.reduce((sum, n) => sum + keypoints[n].score, 0) / names.length;
}

/**
 * Rough frontality check. When the subject turns sideways the shoulder span
 * collapses relative to the torso length, which makes every width measurement
 * meaningless. Returns 0..1.
 */
export function frontality(keypoints: Keypoints): number {
  const shoulderSpan = Math.abs(keypoints.leftShoulder.x - keypoints.rightShoulder.x);
  const hipSpan = Math.abs(keypoints.leftHip.x - keypoints.rightHip.x);
  const torsoLength =
    Math.abs(
      (keypoints.leftHip.y + keypoints.rightHip.y) / 2 -
        (keypoints.leftShoulder.y + keypoints.rightShoulder.y) / 2,
    ) || 1;

  // A front-facing adult sits near 0.75 for shoulders and 0.45 for hips
  // relative to torso length; sideways drops both towards zero.
  const shoulderRatio = shoulderSpan / torsoLength;
  const hipRatio = hipSpan / torsoLength;
  const normalised = Math.min(1, shoulderRatio / 0.7) * 0.6 + Math.min(1, hipRatio / 0.4) * 0.4;
  return clamp01(normalised);
}

/** Midline x of the torso at a given row, interpolated shoulders → hips. */
export function torsoCenterX(keypoints: Keypoints, y: number): number {
  const shoulderY = (keypoints.leftShoulder.y + keypoints.rightShoulder.y) / 2;
  const hipY = (keypoints.leftHip.y + keypoints.rightHip.y) / 2;
  const shoulderX = (keypoints.leftShoulder.x + keypoints.rightShoulder.x) / 2;
  const hipX = (keypoints.leftHip.x + keypoints.rightHip.x) / 2;
  if (hipY === shoulderY) return (shoulderX + hipX) / 2;
  const t = (y - shoulderY) / (hipY - shoulderY);
  return shoulderX + (hipX - shoulderX) * t;
}

export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}
