/**
 * Prime Score, body-type classification, composition estimates and coaching
 * priorities. Pure functions over measurements — no I/O, no model access.
 *
 * Scoring is driven by *ratios* rather than absolute centimetres on purpose:
 * ratios survive the depth assumptions baked into `measure.ts`, absolute
 * girths do not.
 */

import type {
  AnalysisQuality,
  AnalysisWarning,
  BodyMeasurements,
  BodyRatios,
  BodyTypeResult,
  Estimates,
  Recommendation,
  ScanSubject,
  Sex,
} from './types';
import { clamp01 } from './pose';

/**
 * Target bands per sex. `ideal` is where the component score peaks; `floor`
 * and `ceiling` bound the useful range. Sources: shoulder-to-waist ~1.618 is
 * the widely used "adonis" target for men; WHR thresholds follow WHO cut-offs
 * (0.90 men / 0.85 women); waist-to-height <0.5 is the NICE guideline.
 */
const TARGETS: Record<Sex, {
  shoulderToWaist: { floor: number; ideal: number };
  chestToWaist: { floor: number; ideal: number };
  waistToHip: { ideal: number; ceiling: number };
  waistToHeight: { ideal: number; ceiling: number };
}> = {
  male: {
    shoulderToWaist: { floor: 1.15, ideal: 1.62 },
    chestToWaist: { floor: 1.05, ideal: 1.4 },
    waistToHip: { ideal: 0.85, ceiling: 1.0 },
    waistToHeight: { ideal: 0.45, ceiling: 0.6 },
  },
  female: {
    shoulderToWaist: { floor: 1.1, ideal: 1.45 },
    chestToWaist: { floor: 1.0, ideal: 1.3 },
    waistToHip: { ideal: 0.72, ceiling: 0.9 },
    waistToHeight: { ideal: 0.42, ceiling: 0.58 },
  },
};

/** Observed range of `silhouetteSymmetry` on upright frontal photographs. */
const SYMMETRY_BAND = { floor: 0.82, ideal: 0.985 } as const;

/** Weights sum to 1. Symmetry and posture are deliberately minor. */
const WEIGHTS = {
  shoulderToWaist: 0.32,
  chestToWaist: 0.16,
  waistToHip: 0.18,
  waistToHeight: 0.2,
  symmetry: 0.08,
  posture: 0.06,
} as const;

/** Rises from 0 at `floor` to 1 at `ideal`, then holds. */
function risingScore(value: number, floor: number, ideal: number): number {
  return clamp01((value - floor) / (ideal - floor));
}

/** Holds at 1 up to `ideal`, then falls to 0 at `ceiling`. */
function fallingScore(value: number, ideal: number, ceiling: number): number {
  if (value <= ideal) return 1;
  return clamp01((ceiling - value) / (ceiling - ideal));
}

export interface ScoreBreakdown {
  shoulderToWaist: number;
  chestToWaist: number;
  waistToHip: number;
  waistToHeight: number;
  /** Null when the scan could not judge symmetry; excluded from the total. */
  symmetry: number | null;
  posture: number;
}

export function scoreComponents(ratios: BodyRatios, sex: Sex): ScoreBreakdown {
  const t = TARGETS[sex];
  return {
    shoulderToWaist: risingScore(ratios.shoulderToWaist, t.shoulderToWaist.floor, t.shoulderToWaist.ideal),
    chestToWaist: risingScore(ratios.chestToWaist, t.chestToWaist.floor, t.chestToWaist.ideal),
    waistToHip: fallingScore(ratios.waistToHip, t.waistToHip.ideal, t.waistToHip.ceiling),
    waistToHeight: fallingScore(ratios.waistToHeight, t.waistToHeight.ideal, t.waistToHeight.ceiling),
    // Real bodies never hit 1.0 on this measure, and a handheld frontal photo
    // adds its own tilt, so the raw value clusters in roughly 0.82..0.99.
    // Rescaling across that band keeps the component discriminating instead of
    // pinning almost everyone at 0 or 1.
    // TODO(calibration): SYMMETRY_BAND and the DEPTH_RATIO table in measure.ts
    // are the two places that need fitting against tape-measure ground truth
    // before the centimetre readouts can be presented as anything but estimates.
    symmetry:
      ratios.symmetry == null
        ? null
        : clamp01((ratios.symmetry - SYMMETRY_BAND.floor) / (SYMMETRY_BAND.ideal - SYMMETRY_BAND.floor)),
    posture: ratios.posture,
  };
}

/**
 * 0..10 with one decimal, matching the gauge in the design.
 *
 * Components that could not be measured are dropped and the remaining weights
 * are renormalised, so an unmeasurable symmetry neither rewards nor punishes.
 */
export function primeScore(ratios: BodyRatios, sex: Sex): number {
  const c = scoreComponents(ratios, sex);

  let weighted = 0;
  let totalWeight = 0;
  for (const key of Object.keys(WEIGHTS) as Array<keyof typeof WEIGHTS>) {
    const value = c[key];
    if (value == null) continue;
    weighted += value * WEIGHTS[key];
    totalWeight += WEIGHTS[key];
  }
  const normalised = totalWeight > 0 ? weighted / totalWeight : 0;

  // Map to 1..10 rather than 0..10: a detected, upright human is never a zero,
  // and a 0.0 readout reads as a failure rather than a result.
  return Math.round((1 + normalised * 9) * 10) / 10;
}

export function classifyBodyType(ratios: BodyRatios, sex: Sex): BodyTypeResult {
  const t = TARGETS[sex];
  const { shoulderToWaist, waistToHip, waistToHeight } = ratios;

  const shoulderDominant = shoulderToWaist >= (sex === 'male' ? 1.45 : 1.35);
  const hipDominant = waistToHip <= (sex === 'male' ? 0.78 : 0.72);
  const thickWaist = waistToHeight >= t.waistToHeight.ceiling * 0.92;

  let id: BodyTypeResult['id'];
  if (thickWaist) id = 'oval';
  else if (shoulderDominant && hipDominant) id = 'hourglass';
  else if (shoulderDominant) id = 'invertedTriangle';
  else if (hipDominant) id = 'triangle';
  else id = 'rectangle';

  const isPrime =
    shoulderToWaist >= (sex === 'male' ? 1.6 : 1.4) &&
    waistToHip <= t.waistToHip.ideal + 0.05 &&
    waistToHeight <= t.waistToHeight.ideal + 0.05;

  return { id, isPrime };
}

/**
 * Relative Fat Mass (Woolcott & Bergman, 2018) — a validated single-equation
 * estimator that needs only height and waist girth, which is exactly what a
 * frontal scan can supply. Reported with a band because our waist girth is
 * itself an estimate.
 */
export function estimateComposition(
  measurements: BodyMeasurements,
  ratios: BodyRatios,
  subject: ScanSubject,
): Estimates {
  const constant = subject.sex === 'male' ? 64 : 76;
  const rfm = constant - 20 * (subject.heightCm / measurements.waist.circumferenceCm);
  const bodyFatPercent = Math.max(3, Math.min(60, rfm));

  const c = scoreComponents(ratios, subject.sex);
  // Muscularity index: how much the frame flares out relative to the waist.
  // Symmetry only refines it, so when it is unavailable the frame terms are
  // rescaled to fill its share instead of the index silently dropping.
  const frame = c.shoulderToWaist * 0.55 + c.chestToWaist * 0.3;
  const muscleIndex = Math.round(
    clamp01(c.symmetry == null ? frame / 0.85 : frame + c.symmetry * 0.15) * 100,
  );

  return {
    bodyFatPercent: Math.round(bodyFatPercent * 10) / 10,
    bodyFatBand: 2,
    muscleIndex,
  };
}

/** Ordered coaching priorities — the biggest deficits first. */
export function buildRecommendations(ratios: BodyRatios, sex: Sex): Recommendation[] {
  const c = scoreComponents(ratios, sex);
  const candidates: Recommendation[] = [
    { id: 'narrowWaist', weight: (1 - c.waistToHeight) * 1.15 + (1 - c.waistToHip) * 0.6 },
    { id: 'widenShoulders', weight: (1 - c.shoulderToWaist) * 1.1 },
    { id: 'buildChest', weight: (1 - c.chestToWaist) * 0.9 },
    { id: 'improvePosture', weight: (1 - c.posture) * 0.8 },
    { id: 'fixSymmetry', weight: c.symmetry == null ? 0 : (1 - c.symmetry) * 0.7 },
    { id: 'addLowerBody', weight: ratios.waistToHip < (sex === 'male' ? 0.72 : 0.65) ? 0.45 : 0 },
  ];

  const ranked = candidates.filter((r) => r.weight > 0.12).sort((a, b) => b.weight - a.weight);
  return ranked.length > 0 ? ranked.slice(0, 3) : [{ id: 'maintain', weight: 1 }];
}

export interface QualityInput {
  /** True when symmetry could not be measured from this frame. */
  symmetryUnavailable: boolean;
  torsoConfidence: number;
  frontality: number;
  mergedRatio: number;
  /** Subject height in pixels relative to the frame height. */
  fillRatio: number;
  /** True when the silhouette touches the top or bottom frame edge. */
  cropped: boolean;
}

export function assessQuality(input: QualityInput): AnalysisQuality {
  const warnings: AnalysisWarning[] = [];
  if (input.torsoConfidence < 0.6) warnings.push('lowKeypointConfidence');
  if (input.frontality < 0.6) warnings.push('notFacingCamera');
  if (input.mergedRatio > 0.35) warnings.push('armsTouchingTorso');
  if (input.cropped) warnings.push('bodyCropped');
  if (input.fillRatio < 0.45) warnings.push('smallSubject');
  if (input.symmetryUnavailable) warnings.push('symmetryUnavailable');

  const score = clamp01(
    input.torsoConfidence * 0.3 +
      input.frontality * 0.25 +
      (1 - Math.min(1, input.mergedRatio)) * 0.2 +
      (input.cropped ? 0 : 0.15) +
      clamp01(input.fillRatio / 0.7) * 0.1,
  );

  return { score, warnings };
}
