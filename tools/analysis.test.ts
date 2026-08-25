/**
 * Unit tests for the analysis maths.
 *
 * These use synthetic silhouettes with known geometry rather than photographs,
 * so every expected value is derivable by hand. Model-in-the-loop behaviour is
 * covered separately by tools/validate.ts and tools/invariance.ts.
 *
 *   npm test
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { letterbox, resizeRgba, unletterbox, type RgbaImage } from '../src/features/analysis/preprocess';
import { decodePose, frontality, torsoCenterX, torsoConfidence } from '../src/features/analysis/pose';
import { armCenterAt, buildWidthProfile, silhouetteSymmetry, verticalExtent, widthAt } from '../src/features/analysis/silhouette';
import { computeRatios, ellipsePerimeter, measureBody, postureScore } from '../src/features/analysis/measure';
import {
  assessQuality,
  buildRecommendations,
  classifyBodyType,
  estimateComposition,
  primeScore,
  scoreComponents,
} from '../src/features/analysis/score';
import type { AlphaMask, BodyRatios, Keypoints, ScanSubject } from '../src/features/analysis/types';

// ---------------------------------------------------------------- fixtures

const MASK_W = 200;
const MASK_H = 400;

interface SyntheticBody {
  /** Torso half-width per row band. */
  torsoHalf: (y: number) => number;
  /** Gap between torso edge and arm; <= 0 fuses the arm into the torso. */
  armGap: number;
  armHalf: number;
  /** Rows the arms span. */
  armFrom: number;
  armTo: number;
  top: number;
  bottom: number;
  /** Shifts the whole body right — a framing artefact, not asymmetry. */
  offset?: number;
  /** Overrides the subject-left half-width, producing genuine lopsidedness. */
  leftHalf?: (y: number) => number;
}

/** Builds a hard-edged silhouette: torso column plus two arm columns. */
function syntheticMask(body: SyntheticBody): AlphaMask {
  const data = new Float32Array(MASK_W * MASK_H);
  const centre = MASK_W / 2 + (body.offset ?? 0);

  for (let y = body.top; y <= body.bottom; y += 1) {
    const half = body.torsoHalf(y);
    const halves = { [-1]: half, [1]: body.leftHalf?.(y) ?? half } as Record<number, number>;

    for (let x = Math.round(centre - halves[-1]); x <= Math.round(centre + halves[1]); x += 1) {
      data[y * MASK_W + x] = 1;
    }

    if (y >= body.armFrom && y <= body.armTo) {
      for (const side of [-1, 1]) {
        const armCentre = centre + side * (halves[side] + body.armGap + body.armHalf);
        for (let x = Math.round(armCentre - body.armHalf); x <= Math.round(armCentre + body.armHalf); x += 1) {
          if (x >= 0 && x < MASK_W) data[y * MASK_W + x] = 1;
        }
      }
    }
  }

  return { width: MASK_W, height: MASK_H, data };
}

/**
 * Landmarks for a 180 cm adult at 2 px/cm, drawn from standard anthropometry:
 * crown at row 20, shoulders 34 cm below it, hip joints 88 cm below it,
 * biacromial span 45 cm, hip-joint span 17 cm. Arms hang at x = centre ± 44,
 * matching where `syntheticMask` paints them.
 */
function keypoints(overrides: Partial<Record<keyof Keypoints, { x: number; y: number; score?: number }>> = {}): Keypoints {
  const base = (x: number, y: number) => ({ x, y, score: 0.95 });
  const centre = MASK_W / 2;
  const built: Keypoints = {
    nose: base(centre, 44),
    leftEye: base(centre + 5, 40),
    rightEye: base(centre - 5, 40),
    leftEar: base(centre + 10, 44),
    rightEar: base(centre - 10, 44),
    leftShoulder: base(centre + 45, 88),
    rightShoulder: base(centre - 45, 88),
    leftElbow: base(centre + 44, 150),
    rightElbow: base(centre - 44, 150),
    leftWrist: base(centre + 44, 205),
    rightWrist: base(centre - 44, 205),
    leftHip: base(centre + 17, 196),
    rightHip: base(centre - 17, 196),
    leftKnee: base(centre + 16, 290),
    rightKnee: base(centre - 16, 290),
    leftAnkle: base(centre + 14, 372),
    rightAnkle: base(centre - 14, 372),
  };
  for (const [name, value] of Object.entries(overrides)) {
    const key = name as keyof Keypoints;
    built[key] = { x: value!.x, y: value!.y, score: value!.score ?? 0.95 };
  }
  return built;
}

/** Torso 45 cm across the shoulders tapering to 30 cm at the waist, at 2 px/cm. */
const TAPERED = (y: number) => {
  if (y < 88) return 45;
  if (y > 196) return 35;
  return 45 - ((y - 88) / 108) * 15;
};

const SUBJECT: ScanSubject = { sex: 'male', heightCm: 180 };

function ratios(overrides: Partial<BodyRatios> = {}): BodyRatios {
  return {
    shoulderToWaist: 1.4,
    chestToWaist: 1.2,
    waistToHip: 0.85,
    waistToHeight: 0.46,
    symmetry: 0.95,
    posture: 0.9,
    ...overrides,
  };
}

// ------------------------------------------------------------- preprocess

describe('preprocess', () => {
  it('letterboxes without distorting the aspect ratio', () => {
    const src: RgbaImage = { width: 300, height: 600, data: new Uint8Array(300 * 600 * 4).fill(255) };
    const { image, info } = letterbox(src, 640);

    assert.equal(image.width, 640);
    assert.equal(image.height, 640);
    // 600 is the long edge, so the scale is 640/600 and the width is padded.
    assert.ok(Math.abs(info.scale - 640 / 600) < 1e-9);
    assert.ok(info.padY === 0);
    assert.ok(info.padX > 0);
  });

  it('round-trips coordinates back to source pixels', () => {
    const src: RgbaImage = { width: 480, height: 640, data: new Uint8Array(480 * 640 * 4) };
    const { info } = letterbox(src, 640);

    for (const point of [
      { x: 0, y: 0 },
      { x: 240, y: 320 },
      { x: 479, y: 639 },
    ]) {
      const boxed = {
        x: point.x * info.scale + info.padX,
        y: point.y * info.scale + info.padY,
      };
      const back = unletterbox(boxed.x, boxed.y, info);
      assert.ok(Math.abs(back.x - point.x) < 1e-6, `x ${back.x} != ${point.x}`);
      assert.ok(Math.abs(back.y - point.y) < 1e-6, `y ${back.y} != ${point.y}`);
    }
  });

  it('resizes to the requested dimensions', () => {
    const src: RgbaImage = { width: 100, height: 200, data: new Uint8Array(100 * 200 * 4).fill(7) };
    const out = resizeRgba(src, 50, 100);
    assert.equal(out.width, 50);
    assert.equal(out.height, 100);
    assert.equal(out.data.length, 50 * 100 * 4);
  });
});

// -------------------------------------------------------------------- pose

describe('pose decoding', () => {
  const ANCHORS = 4;

  function poseTensor(bestIndex: number, score: number): Float32Array {
    const out = new Float32Array(56 * ANCHORS);
    const set = (channel: number, index: number, value: number) => {
      out[channel * ANCHORS + index] = value;
    };
    set(0, bestIndex, 320); // cx
    set(1, bestIndex, 320); // cy
    set(2, bestIndex, 100); // w
    set(3, bestIndex, 200); // h
    set(4, bestIndex, score);
    // Keypoint 0 (nose) at the box centre.
    set(5, bestIndex, 320);
    set(6, bestIndex, 260);
    set(7, bestIndex, 0.9);
    return out;
  }

  const info = { scale: 1, padX: 0, padY: 0, size: 640 };

  it('picks the highest-scoring anchor and converts the box', () => {
    const detection = decodePose(poseTensor(2, 0.88), info, { anchors: ANCHORS });
    assert.ok(detection);
    assert.ok(Math.abs(detection.score - 0.88) < 1e-6, `score ${detection.score}`);
    assert.equal(detection.box.x, 270);
    assert.equal(detection.box.y, 220);
    assert.equal(detection.box.width, 100);
    assert.equal(detection.box.height, 200);
    assert.equal(detection.keypoints.nose.x, 320);
    assert.equal(detection.keypoints.nose.y, 260);
  });

  it('rejects detections below the score threshold', () => {
    assert.equal(decodePose(poseTensor(1, 0.2), info, { anchors: ANCHORS, minScore: 0.45 }), null);
  });

  it('scores torso confidence from the four measurement landmarks only', () => {
    const kp = keypoints({
      leftShoulder: { x: 130, y: 100, score: 0.5 },
      rightShoulder: { x: 70, y: 100, score: 0.5 },
      leftHip: { x: 118, y: 240, score: 0.5 },
      rightHip: { x: 82, y: 240, score: 0.5 },
      nose: { x: 100, y: 40, score: 0.01 },
    });
    assert.ok(Math.abs(torsoConfidence(kp) - 0.5) < 1e-9);
  });

  it('drops frontality when the subject turns sideways', () => {
    const facing = keypoints();
    const sideways = keypoints({
      leftShoulder: { x: 104, y: 88 },
      rightShoulder: { x: 96, y: 88 },
      leftHip: { x: 102, y: 196 },
      rightHip: { x: 98, y: 196 },
    });
    assert.ok(frontality(facing) > 0.9);
    assert.ok(frontality(sideways) < 0.3);
  });

  it('interpolates the torso midline between shoulders and hips', () => {
    const kp = keypoints({
      leftShoulder: { x: 140, y: 100 },
      rightShoulder: { x: 100, y: 100 },
      leftHip: { x: 120, y: 200 },
      rightHip: { x: 80, y: 200 },
    });
    assert.equal(torsoCenterX(kp, 100), 120);
    assert.equal(torsoCenterX(kp, 200), 100);
    assert.equal(torsoCenterX(kp, 150), 110);
  });
});

// -------------------------------------------------------------- silhouette

describe('silhouette', () => {
  it('finds the crown and sole rows', () => {
    const mask = syntheticMask({ torsoHalf: TAPERED, armGap: 6, armHalf: 10, armFrom: 88, armTo: 205, top: 20, bottom: 380 });
    const extent = verticalExtent(mask);
    assert.equal(extent.topPx, 20);
    assert.equal(extent.bottomPx, 380);
  });

  it('measures the torso and ignores separated arms', () => {
    const mask = syntheticMask({ torsoHalf: () => 30, armGap: 8, armHalf: 10, armFrom: 88, armTo: 205, top: 20, bottom: 380 });
    const profile = buildWidthProfile(mask, keypoints(), { fromY: 95, toY: 190 });

    // Torso spans centre ± 30, inclusive, so 61 px.
    const width = widthAt(profile, 140);
    assert.ok(width != null && Math.abs(width - 61) <= 1, `expected ~61, got ${width}`);
    assert.equal(profile.slices.every((s) => !s.armsMerged), true);
    assert.equal(profile.cleanRows, profile.slices.length);
  });

  it('clips fused arms back off the torso width', () => {
    const separated = syntheticMask({ torsoHalf: () => 30, armGap: 8, armHalf: 10, armFrom: 88, armTo: 205, top: 20, bottom: 380 });
    const fused = syntheticMask({ torsoHalf: () => 30, armGap: 0, armHalf: 10, armFrom: 88, armTo: 205, top: 20, bottom: 380 });

    const kp = keypoints();
    const clean = buildWidthProfile(separated, kp, { fromY: 95, toY: 190 });
    const merged = buildWidthProfile(fused, kp, { fromY: 95, toY: 190 });

    const cleanWidth = widthAt(clean, 140)!;
    const mergedWidth = widthAt(merged, 140)!;

    // Un-clipped, the fused mask reads torso + both arms = 101 px against a
    // true torso of 61. The clip must recover most of that gap; it cannot close
    // it entirely, because a fully fused matte never reveals the arm thickness.
    assert.ok(mergedWidth < 75, `fused width ${mergedWidth} should be clipped well below 101`);
    assert.ok(Math.abs(mergedWidth - cleanWidth) <= 12, `fused ${mergedWidth} vs clean ${cleanWidth}`);
    assert.ok(merged.mergedRatio > 0.5, 'fused rows must be flagged');
  });

  const SYMMETRY_BODY = {
    torsoHalf: () => 30,
    armGap: 8,
    armHalf: 10,
    armFrom: 88,
    armTo: 205,
    top: 20,
    bottom: 380,
  };

  it('reports near-perfect symmetry for an even body', () => {
    const kp = keypoints();
    const profile = buildWidthProfile(syntheticMask(SYMMETRY_BODY), kp, { fromY: 95, toY: 190 });
    const symmetry = silhouetteSymmetry(profile, kp);
    assert.ok(symmetry != null && symmetry > 0.98, `expected ~1, got ${symmetry}`);
  });

  it('ignores a rigid offset, which is framing rather than asymmetry', () => {
    const kp = keypoints();
    const profile = buildWidthProfile(syntheticMask({ ...SYMMETRY_BODY, offset: 8 }), kp, {
      fromY: 95,
      toY: 190,
    });
    const symmetry = silhouetteSymmetry(profile, kp);
    assert.ok(symmetry != null && symmetry > 0.95, `a shifted-but-even body is symmetric, got ${symmetry}`);
  });

  it('detects a genuinely lopsided torso', () => {
    const kp = keypoints();
    // One side flares out down the torso while the other stays straight, which
    // is the shape asymmetry a physique actually shows.
    const profile = buildWidthProfile(
      syntheticMask({ ...SYMMETRY_BODY, leftHalf: (y) => 30 + Math.max(0, y - 95) * 0.25 }),
      kp,
      { fromY: 95, toY: 190 },
    );
    const symmetry = silhouetteSymmetry(profile, kp);
    assert.ok(symmetry != null && symmetry < 0.9, `expected clear asymmetry, got ${symmetry}`);
  });

  it('refuses to report symmetry when too few rows are clean', () => {
    const kp = keypoints();
    const fused = buildWidthProfile(
      syntheticMask({ torsoHalf: () => 30, armGap: 0, armHalf: 10, armFrom: 88, armTo: 205, top: 20, bottom: 380 }),
      kp,
      { fromY: 95, toY: 190 },
    );
    assert.equal(silhouetteSymmetry(fused, kp), null);
  });

  it('follows the arm polyline between shoulder, elbow and wrist', () => {
    const kp = keypoints({
      leftShoulder: { x: 130, y: 100 },
      leftElbow: { x: 150, y: 200 },
      leftWrist: { x: 140, y: 300 },
    });
    assert.equal(armCenterAt(kp, 'left', 100), 130);
    assert.equal(armCenterAt(kp, 'left', 150), 140);
    assert.equal(armCenterAt(kp, 'left', 200), 150);
    assert.equal(armCenterAt(kp, 'left', 250), 145);
    // Above the shoulder and below the wrist the endpoints are held.
    assert.equal(armCenterAt(kp, 'left', 50), 130);
    assert.equal(armCenterAt(kp, 'left', 350), 140);
  });
});

// ----------------------------------------------------------------- measure

describe('measurement', () => {
  it('treats a circular cross-section as a circle', () => {
    // Ramanujan's approximation is exact when the ellipse is a circle.
    assert.ok(Math.abs(ellipsePerimeter(10, 10) - Math.PI * 10) < 1e-9);
  });

  it('grows the perimeter monotonically with width', () => {
    let previous = 0;
    for (const width of [10, 20, 30, 40]) {
      const perimeter = ellipsePerimeter(width, width * 0.75);
      assert.ok(perimeter > previous);
      previous = perimeter;
    }
  });

  it('derives scale from the stated height', () => {
    const mask = syntheticMask({ torsoHalf: TAPERED, armGap: 8, armHalf: 10, armFrom: 88, armTo: 205, top: 20, bottom: 380 });
    const kp = keypoints();
    const profile = buildWidthProfile(mask, kp, { fromY: 88, toY: 250 });
    const measured = measureBody({ mask, profile, keypoints: kp, subject: SUBJECT });

    // Silhouette spans rows 20..380, i.e. 360 px for 180 cm.
    assert.equal(measured.bodyHeightPx, 360);
    assert.ok(Math.abs(measured.pxPerCm - 2) < 1e-9);
  });

  it('puts the waist narrower than the shoulders on a tapered body', () => {
    const mask = syntheticMask({ torsoHalf: TAPERED, armGap: 8, armHalf: 10, armFrom: 88, armTo: 205, top: 20, bottom: 380 });
    const kp = keypoints();
    const profile = buildWidthProfile(mask, kp, { fromY: 88, toY: 250 });
    const measured = measureBody({ mask, profile, keypoints: kp, subject: SUBJECT });

    assert.ok(
      measured.waist.widthCm < measured.shoulders.widthCm,
      `waist ${measured.waist.widthCm} should be under shoulders ${measured.shoulders.widthCm}`,
    );
    const computed = computeRatios(measured, profile, kp, SUBJECT);
    assert.ok(computed.shoulderToWaist > 1, 'a tapered torso must score above 1');
  });

  it('penalises a head displaced from the pelvis', () => {
    const upright = keypoints();
    const leaning = keypoints({ nose: { x: 140, y: 40 } });
    assert.ok(postureScore(upright) > 0.95);
    assert.ok(postureScore(leaning) < postureScore(upright));
  });
});

// ------------------------------------------------------------------ score

describe('scoring', () => {
  it('rises with the shoulder-to-waist ratio and saturates at the target', () => {
    const low = primeScore(ratios({ shoulderToWaist: 1.2 }), 'male');
    const mid = primeScore(ratios({ shoulderToWaist: 1.45 }), 'male');
    const high = primeScore(ratios({ shoulderToWaist: 1.62 }), 'male');
    const beyond = primeScore(ratios({ shoulderToWaist: 2.1 }), 'male');

    assert.ok(low < mid && mid < high, `${low} < ${mid} < ${high}`);
    assert.equal(high, beyond, 'past the ideal the component should hold, not keep climbing');
  });

  it('keeps the score inside 1..10', () => {
    const worst = primeScore(
      ratios({ shoulderToWaist: 0.5, chestToWaist: 0.5, waistToHip: 1.4, waistToHeight: 0.8, symmetry: 0.5, posture: 0 }),
      'male',
    );
    const best = primeScore(
      ratios({ shoulderToWaist: 2, chestToWaist: 2, waistToHip: 0.7, waistToHeight: 0.4, symmetry: 1, posture: 1 }),
      'male',
    );
    assert.equal(worst, 1);
    assert.equal(best, 10);
  });

  it('renormalises the weights when symmetry is unmeasurable', () => {
    // With every other component perfect, an absent symmetry must not drag the
    // total down — it should score the same as a perfect symmetry would.
    const perfect = ratios({ shoulderToWaist: 2, chestToWaist: 2, waistToHip: 0.7, waistToHeight: 0.4, posture: 1 });
    assert.equal(primeScore({ ...perfect, symmetry: 1 }, 'male'), primeScore({ ...perfect, symmetry: null }, 'male'));
    assert.equal(scoreComponents({ ...perfect, symmetry: null }, 'male').symmetry, null);
  });

  it('applies sex-specific targets', () => {
    const shape = ratios({ shoulderToWaist: 1.45, waistToHip: 0.78 });
    assert.ok(primeScore(shape, 'female') > primeScore(shape, 'male'));
  });

  it('classifies the archetypes', () => {
    assert.equal(classifyBodyType(ratios({ shoulderToWaist: 1.7, waistToHip: 0.85 }), 'male').id, 'invertedTriangle');
    assert.equal(classifyBodyType(ratios({ shoulderToWaist: 1.7, waistToHip: 0.7 }), 'male').id, 'hourglass');
    assert.equal(classifyBodyType(ratios({ shoulderToWaist: 1.2, waistToHip: 0.85 }), 'male').id, 'rectangle');
    assert.equal(classifyBodyType(ratios({ shoulderToWaist: 1.2, waistToHip: 0.7 }), 'male').id, 'triangle');
    assert.equal(classifyBodyType(ratios({ shoulderToWaist: 1.7, waistToHeight: 0.58 }), 'male').id, 'oval');
  });

  it('marks Prime only when every band is met', () => {
    assert.equal(classifyBodyType(ratios({ shoulderToWaist: 1.65, waistToHip: 0.84, waistToHeight: 0.44 }), 'male').isPrime, true);
    assert.equal(classifyBodyType(ratios({ shoulderToWaist: 1.65, waistToHip: 0.84, waistToHeight: 0.56 }), 'male').isPrime, false);
  });

  it('estimates body fat with the published RFM equation', () => {
    const measurements = {
      shoulders: { widthCm: 45, circumferenceCm: 120, yPx: 0 },
      chest: { widthCm: 36, circumferenceCm: 100, yPx: 0 },
      waist: { widthCm: 30, circumferenceCm: 80, yPx: 0 },
      hips: { widthCm: 35, circumferenceCm: 95, yPx: 0 },
      pxPerCm: 2,
      bodyHeightPx: 360,
    };

    // RFM(male) = 64 - 20 * (height / waist) = 64 - 20 * (180/80) = 19.
    const male = estimateComposition(measurements, ratios(), { sex: 'male', heightCm: 180 });
    assert.ok(Math.abs(male.bodyFatPercent - 19) < 0.05, `got ${male.bodyFatPercent}`);

    // RFM(female) is the same equation with a constant of 76.
    const female = estimateComposition(measurements, ratios(), { sex: 'female', heightCm: 180 });
    assert.ok(Math.abs(female.bodyFatPercent - 31) < 0.05, `got ${female.bodyFatPercent}`);
  });

  it('ranks the largest deficit first', () => {
    const narrowShoulders = buildRecommendations(
      ratios({ shoulderToWaist: 1.15, chestToWaist: 1.35, waistToHeight: 0.44, posture: 1, symmetry: 0.99 }),
      'male',
    );
    assert.equal(narrowShoulders[0].id, 'widenShoulders');

    const thickWaist = buildRecommendations(
      ratios({ shoulderToWaist: 1.62, chestToWaist: 1.4, waistToHeight: 0.6, waistToHip: 1.0, posture: 1, symmetry: 0.99 }),
      'male',
    );
    assert.equal(thickWaist[0].id, 'narrowWaist');
  });

  it('falls back to maintenance advice when nothing is deficient', () => {
    const advice = buildRecommendations(
      ratios({ shoulderToWaist: 2, chestToWaist: 2, waistToHip: 0.75, waistToHeight: 0.4, symmetry: 1, posture: 1 }),
      'male',
    );
    assert.equal(advice.length, 1);
    assert.equal(advice[0].id, 'maintain');
  });

  it('returns at most three priorities', () => {
    const advice = buildRecommendations(
      ratios({ shoulderToWaist: 1.1, chestToWaist: 1.0, waistToHip: 1.0, waistToHeight: 0.62, symmetry: 0.8, posture: 0.2 }),
      'male',
    );
    assert.ok(advice.length <= 3);
  });

  it('collects capture warnings', () => {
    const quality = assessQuality({
      symmetryUnavailable: true,
      torsoConfidence: 0.4,
      frontality: 0.4,
      mergedRatio: 0.8,
      fillRatio: 0.2,
      cropped: true,
    });
    assert.deepEqual(new Set(quality.warnings), new Set([
      'lowKeypointConfidence',
      'notFacingCamera',
      'armsTouchingTorso',
      'bodyCropped',
      'smallSubject',
      'symmetryUnavailable',
    ]));
    assert.ok(quality.score < 0.4);
  });

  it('stays silent on a clean capture', () => {
    const quality = assessQuality({
      symmetryUnavailable: false,
      torsoConfidence: 0.95,
      frontality: 0.95,
      mergedRatio: 0.05,
      fillRatio: 0.8,
      cropped: false,
    });
    assert.deepEqual(quality.warnings, []);
    assert.ok(quality.score > 0.9);
  });
});
