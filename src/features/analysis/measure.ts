/**
 * Turns a silhouette + pose into real-world measurements.
 *
 * Scale comes from the subject's stated standing height: it is the only
 * reference a single uncalibrated phone photo can offer. Everything downstream
 * inherits that assumption, which is why height is a required profile field.
 */

import type {
  AlphaMask,
  BodyMeasurements,
  BodyRatios,
  Keypoints,
  ScanSubject,
  SiteMeasurement,
  WidthProfile,
} from './types';
import { narrowestRow, silhouetteSymmetry, widestRow, widthAt } from './silhouette';
import { clamp01 } from './pose';

/**
 * Depth-to-width ratios per site, used to turn a frontal width into an
 * elliptical girth. A single frontal photo cannot see depth, so these are
 * population averages from anthropometric surveys, not measurements. They are
 * the largest single source of error in the reported centimetre values, which
 * is why the UI presents girths as estimates and drives scoring off ratios.
 */
const DEPTH_RATIO = {
  shoulders: 0.62,
  chest: 0.72,
  waist: 0.76,
  hips: 0.74,
} as const;

/** Ramanujan's second approximation of an ellipse perimeter. */
export function ellipsePerimeter(width: number, depth: number): number {
  const a = width / 2;
  const b = depth / 2;
  const h = ((a - b) * (a - b)) / ((a + b) * (a + b));
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

function site(widthPx: number, yPx: number, pxPerCm: number, depthRatio: number): SiteMeasurement {
  const widthCm = widthPx / pxPerCm;
  return {
    widthCm,
    circumferenceCm: ellipsePerimeter(widthCm, widthCm * depthRatio),
    yPx,
  };
}

export interface MeasureInput {
  mask: AlphaMask;
  profile: WidthProfile;
  keypoints: Keypoints;
  subject: ScanSubject;
}

export function measureBody({ profile, keypoints, subject }: MeasureInput): BodyMeasurements {
  const shoulderY = (keypoints.leftShoulder.y + keypoints.rightShoulder.y) / 2;
  const hipY = (keypoints.leftHip.y + keypoints.rightHip.y) / 2;
  const torso = Math.max(1, hipY - shoulderY);

  const bodyHeightPx = Math.max(1, profile.bottomPx - profile.topPx);
  const pxPerCm = bodyHeightPx / subject.heightCm;

  // Shoulders: the deltoid peak sits just below the acromion and *above* the
  // armpit, so the full silhouette is the right measurement here — clipping the
  // arms away at this height would cut off the very muscle being measured.
  const shoulderBand = { from: shoulderY - torso * 0.02, to: shoulderY + torso * 0.12 };
  const shoulderSlice = widestRow(profile, shoulderBand.from, shoulderBand.to, 'outer');
  const shoulderRow = shoulderSlice?.y ?? shoulderY + torso * 0.06;
  const shoulderWidth =
    widthAt(profile, shoulderRow, 4, 'outer') ?? shoulderSpanFallback(keypoints);

  // Chest: nipple line sits roughly a quarter of the way down the torso.
  const chestRow = shoulderY + torso * 0.28;
  const chestWidth = widthAt(profile, chestRow) ?? shoulderWidth * 0.92;

  // Waist: the genuine minimum between the lower ribs and the iliac crest,
  // rather than a fixed fraction, because torso proportions vary a lot.
  const waistBand = { from: shoulderY + torso * 0.45, to: hipY + torso * 0.05 };
  const waistSlice = narrowestRow(profile, waistBand.from, waistBand.to);
  const waistRow = waistSlice?.y ?? shoulderY + torso * 0.7;
  const waistWidth = widthAt(profile, waistRow) ?? chestWidth * 0.8;

  // Hips: the gluteal shelf sits only a few centimetres below the hip joints.
  // Searching further down starts measuring the thighs instead.
  const hipSlice = widestRow(profile, hipY - torso * 0.05, hipY + torso * 0.15);
  const hipRow = hipSlice?.y ?? hipY + torso * 0.12;
  const hipWidth = widthAt(profile, hipRow) ?? waistWidth * 1.1;

  return {
    shoulders: site(shoulderWidth, shoulderRow, pxPerCm, DEPTH_RATIO.shoulders),
    chest: site(chestWidth, chestRow, pxPerCm, DEPTH_RATIO.chest),
    waist: site(waistWidth, waistRow, pxPerCm, DEPTH_RATIO.waist),
    hips: site(hipWidth, hipRow, pxPerCm, DEPTH_RATIO.hips),
    pxPerCm,
    bodyHeightPx,
  };
}

function shoulderSpanFallback(keypoints: Keypoints): number {
  // Keypoints mark the joint centres, so widen by the usual deltoid overhang.
  return Math.abs(keypoints.leftShoulder.x - keypoints.rightShoulder.x) * 1.22;
}

export function computeRatios(
  measurements: BodyMeasurements,
  profile: WidthProfile,
  keypoints: Keypoints,
  subject: ScanSubject,
): BodyRatios {
  const { shoulders, chest, waist, hips } = measurements;
  return {
    shoulderToWaist: shoulders.circumferenceCm / waist.circumferenceCm,
    chestToWaist: chest.circumferenceCm / waist.circumferenceCm,
    waistToHip: waist.circumferenceCm / hips.circumferenceCm,
    waistToHeight: waist.circumferenceCm / subject.heightCm,
    symmetry: silhouetteSymmetry(profile, keypoints),
    posture: postureScore(keypoints),
  };
}

/**
 * Posture proxy: how well the head sits over the pelvis, plus how level the
 * shoulders are. Both are visible from a single frontal frame; sagittal
 * posture (kyphosis, pelvic tilt) is not, and is not claimed.
 */
export function postureScore(keypoints: Keypoints): number {
  const shoulderY = (keypoints.leftShoulder.y + keypoints.rightShoulder.y) / 2;
  const hipY = (keypoints.leftHip.y + keypoints.rightHip.y) / 2;
  const torso = Math.max(1, Math.abs(hipY - shoulderY));

  const hipX = (keypoints.leftHip.x + keypoints.rightHip.x) / 2;
  const lateralShift = Math.abs(keypoints.nose.x - hipX) / torso;

  const shoulderTilt =
    Math.abs(keypoints.leftShoulder.y - keypoints.rightShoulder.y) /
    Math.max(1, Math.abs(keypoints.leftShoulder.x - keypoints.rightShoulder.x));

  return clamp01(1 - lateralShift * 1.6) * 0.6 + clamp01(1 - shoulderTilt * 4) * 0.4;
}
