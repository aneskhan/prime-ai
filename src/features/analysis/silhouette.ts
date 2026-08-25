/**
 * Silhouette analysis.
 *
 * MODNet gives a soft alpha matte of the person. Keypoints alone cannot answer
 * "how wide is the waist" — there is no waist landmark — so every girth
 * measurement is taken off this matte, with the pose used to decide which rows
 * to measure and, crucially, where the arms end and the torso begins.
 *
 * Arm handling is the hard part. With the arms hanging flat the matte fuses
 * them into the torso and a naive row width overstates the waist by a full arm
 * on each side. So each row is split into foreground runs: where a side has its
 * own run the arm is already separated and that edge is the torso, and only a
 * side with no separate run is clipped back to the arm's medial edge, derived
 * from the shoulder→elbow→wrist polyline plus an arm thickness. Clipped rows
 * are flagged, which is what drives the capture warning and suppresses the
 * symmetry read-out.
 *
 * This is why the scan screen asks for an A-pose: arms held clear of the body
 * turn every measurement row into the accurate first case.
 */

import type { AlphaMask, Keypoints, TorsoSlice, WidthProfile } from './types';
import { torsoCenterX } from './pose';

const FOREGROUND = 0.5;

/** Upper-arm breadth as a fraction of biacromial breadth (adult population mean). */
const ARM_TO_SHOULDER_RATIO = 0.22;

/** Hand length as a fraction of forearm length (adult population mean). */
const HAND_TO_FOREARM_RATIO = 0.45;

/** Bilinearly resample the model-space matte onto source-image pixels. */
export function resampleMask(mask: AlphaMask, width: number, height: number): AlphaMask {
  const out = new Float32Array(width * height);
  const xRatio = mask.width / width;
  const yRatio = mask.height / height;
  for (let y = 0; y < height; y += 1) {
    const sy = Math.min(mask.height - 1.001, y * yRatio);
    const y0 = sy | 0;
    const wy = sy - y0;
    const row0 = y0 * mask.width;
    const row1 = Math.min(mask.height - 1, y0 + 1) * mask.width;
    for (let x = 0; x < width; x += 1) {
      const sx = Math.min(mask.width - 1.001, x * xRatio);
      const x0 = sx | 0;
      const wx = sx - x0;
      const x1 = Math.min(mask.width - 1, x0 + 1);
      const top = mask.data[row0 + x0] * (1 - wx) + mask.data[row0 + x1] * wx;
      const bottom = mask.data[row1 + x0] * (1 - wx) + mask.data[row1 + x1] * wx;
      out[y * width + x] = top * (1 - wy) + bottom * wy;
    }
  }
  return { width, height, data: out };
}

interface Run {
  start: number;
  end: number;
}

/** Foreground runs on one row, ignoring specks thinner than `minRun`. */
function rowRuns(mask: AlphaMask, y: number, minRun: number): Run[] {
  const runs: Run[] = [];
  const row = y * mask.width;
  let start = -1;
  for (let x = 0; x < mask.width; x += 1) {
    const on = mask.data[row + x] >= FOREGROUND;
    if (on && start < 0) start = x;
    if (!on && start >= 0) {
      if (x - start >= minRun) runs.push({ start, end: x - 1 });
      start = -1;
    }
  }
  if (start >= 0 && mask.width - start >= minRun) runs.push({ start, end: mask.width - 1 });
  return runs;
}

type Side = 'left' | 'right';

/**
 * x of an arm centreline at row `y`, following shoulder → elbow → wrist and
 * holding the endpoint value outside that span.
 */
export function armCenterAt(keypoints: Keypoints, side: Side, y: number): number {
  const shoulder = side === 'left' ? keypoints.leftShoulder : keypoints.rightShoulder;
  const elbow = side === 'left' ? keypoints.leftElbow : keypoints.rightElbow;
  const wrist = side === 'left' ? keypoints.leftWrist : keypoints.rightWrist;

  const segments: Array<readonly [typeof shoulder, typeof elbow]> = [
    [shoulder, elbow],
    [elbow, wrist],
  ];
  for (const [a, b] of segments) {
    const top = a.y <= b.y ? a : b;
    const bottom = a.y <= b.y ? b : a;
    if (y >= top.y && y <= bottom.y) {
      const span = bottom.y - top.y;
      const t = span < 1 ? 0 : (y - top.y) / span;
      return top.x + (bottom.x - top.x) * t;
    }
  }
  return y < shoulder.y ? shoulder.x : wrist.x;
}

/**
 * Median thickness of the arms, measured on rows where the matte separates them
 * from the torso. Returns null when the arms are never separated, in which case
 * the caller degrades confidence rather than inventing a number.
 */
function estimateArmWidth(
  mask: AlphaMask,
  keypoints: Keypoints,
  minRun: number,
  fromY: number,
  toY: number,
): number | null {
  const widths: number[] = [];
  for (let y = Math.max(0, fromY); y <= Math.min(mask.height - 1, toY); y += 1) {
    const runs = rowRuns(mask, y, minRun);
    if (runs.length < 3) continue;
    const center = torsoCenterX(keypoints, y);
    for (const run of runs) {
      // Lateral runs on a multi-run row are arms by construction.
      if (run.start > center || run.end < center) widths.push(run.end - run.start + 1);
    }
  }
  if (widths.length < 6) return null;
  widths.sort((a, b) => a - b);
  return widths[Math.floor(widths.length / 2)];
}

export interface WidthProfileOptions {
  fromY: number;
  toY: number;
}

export function buildWidthProfile(
  mask: AlphaMask,
  keypoints: Keypoints,
  options: WidthProfileOptions,
): WidthProfile {
  const minRun = Math.max(2, Math.round(mask.width * 0.008));
  const fromY = Math.max(0, Math.floor(options.fromY));
  const toY = Math.min(mask.height - 1, Math.ceil(options.toY));

  // When the arms never separate from the torso the matte cannot tell us how
  // thick they are, and cutting at the bare centreline would leave half a limb
  // on each side. Upper-arm breadth runs at roughly 22% of biacromial breadth
  // across adult anthropometric surveys, so the shoulder span — which the pose
  // model does give us — stands in. It is an approximation, and every row it
  // touches is flagged so the result carries the caveat.
  const measuredArmWidth = estimateArmWidth(mask, keypoints, minRun, fromY, toY);
  const shoulderSpan = Math.abs(keypoints.leftShoulder.x - keypoints.rightShoulder.x);
  const armHalf =
    measuredArmWidth != null ? measuredArmWidth / 2 : (shoulderSpan * ARM_TO_SHOULDER_RATIO) / 2;

  // Clipping is only meaningful where a limb could actually be beside the
  // torso. Above the shoulders and below the hands a single run is simply the
  // body, and treating it as "fused" would poison the confidence signal.
  //
  // The span runs past the wrist because the hand does too, and with the arms
  // down the hands land squarely at hip level — exactly where the widest-row
  // search looks. Stopping at the wrist let a hand be measured as hip width.
  // A hand is close to half a forearm long, which is what extends the span.
  const armTop = Math.min(keypoints.leftShoulder.y, keypoints.rightShoulder.y);
  const forearm = Math.max(
    Math.abs(keypoints.leftWrist.y - keypoints.leftElbow.y),
    Math.abs(keypoints.rightWrist.y - keypoints.rightElbow.y),
  );
  const armBottom =
    Math.max(keypoints.leftWrist.y, keypoints.rightWrist.y) + forearm * HAND_TO_FOREARM_RATIO;

  const slices: TorsoSlice[] = [];
  let merged = 0;

  for (let y = fromY; y <= toY; y += 1) {
    const runs = rowRuns(mask, y, minRun);
    if (runs.length === 0) continue;
    const centerX = torsoCenterX(keypoints, y);

    let chosenIndex = runs.findIndex((r) => centerX >= r.start && centerX <= r.end);
    if (chosenIndex < 0) {
      // Midline fell in a gap (a hand crossing the body, say): take the run
      // whose centre is nearest the midline.
      chosenIndex = runs.reduce(
        (best, r, index) =>
          Math.abs((r.start + r.end) / 2 - centerX) <
          Math.abs((runs[best].start + runs[best].end) / 2 - centerX)
            ? index
            : best,
        0,
      );
    }
    const chosen = runs[chosenIndex];

    // A run of its own on either side means the matte already separated that
    // arm, so the chosen run's edge on that side *is* the torso. Only a side
    // with no separate run needs the keypoint-derived cut.
    const inArmSpan = y >= armTop && y <= armBottom;
    const leftFused = inArmSpan && chosenIndex === 0;
    const rightFused = inArmSpan && chosenIndex === runs.length - 1;

    // Sides here are the subject's, so on screen the subject right arm sits at
    // the smaller x.
    const rightArmX = armCenterAt(keypoints, 'right', y);
    const leftArmX = armCenterAt(keypoints, 'left', y);
    const lowerBound = Math.min(rightArmX, leftArmX) + armHalf;
    const upperBound = Math.max(rightArmX, leftArmX) - armHalf;

    const clippedStart = leftFused
      ? Math.max(chosen.start, Math.min(lowerBound, centerX - 1))
      : chosen.start;
    const clippedEnd = rightFused
      ? Math.min(chosen.end, Math.max(upperBound, centerX + 1))
      : chosen.end;

    const armsMerged = leftFused || rightFused;
    if (armsMerged) merged += 1;

    const outerLeft = runs[0].start;
    const outerRight = runs[runs.length - 1].end;

    slices.push({
      y,
      widthPx: Math.max(1, clippedEnd - clippedStart + 1),
      leftPx: clippedStart,
      rightPx: clippedEnd,
      outerWidthPx: outerRight - outerLeft + 1,
      outerLeftPx: outerLeft,
      outerRightPx: outerRight,
      armsMerged,
    });
  }

  const { topPx, bottomPx } = verticalExtent(mask, minRun);

  return {
    slices,
    cleanRows: slices.length - merged,
    topPx,
    bottomPx,
    mergedRatio: slices.length ? merged / slices.length : 1,
  };
}

/** Crown and sole rows of the silhouette, used to convert pixels to centimetres. */
export function verticalExtent(mask: AlphaMask, minRun = 3): { topPx: number; bottomPx: number } {
  let topPx = -1;
  let bottomPx = -1;
  for (let y = 0; y < mask.height; y += 1) {
    if (rowRuns(mask, y, minRun).length > 0) {
      if (topPx < 0) topPx = y;
      bottomPx = y;
    }
  }
  return { topPx: topPx < 0 ? 0 : topPx, bottomPx: bottomPx < 0 ? mask.height - 1 : bottomPx };
}

export type WidthKind = 'torso' | 'outer';

/** Median-of-window width at a row, which suppresses matte noise. */
export function widthAt(
  profile: WidthProfile,
  y: number,
  window = 4,
  kind: WidthKind = 'torso',
): number | null {
  const nearby = profile.slices
    .filter((s) => Math.abs(s.y - y) <= window)
    .map((s) => (kind === 'outer' ? s.outerWidthPx : s.widthPx))
    .sort((a, b) => a - b);
  if (nearby.length === 0) return null;
  return nearby[Math.floor(nearby.length / 2)];
}

/** Row of minimum smoothed width inside a band — the anatomical waist. */
export function narrowestRow(
  profile: WidthProfile,
  fromY: number,
  toY: number,
  kind: WidthKind = 'torso',
): TorsoSlice | null {
  return extremeRow(profile, fromY, toY, (a, b) => a < b, kind);
}

/** Row of maximum smoothed width inside a band — the hip shelf, or the deltoids. */
export function widestRow(
  profile: WidthProfile,
  fromY: number,
  toY: number,
  kind: WidthKind = 'torso',
): TorsoSlice | null {
  return extremeRow(profile, fromY, toY, (a, b) => a > b, kind);
}

function extremeRow(
  profile: WidthProfile,
  fromY: number,
  toY: number,
  better: (a: number, b: number) => boolean,
  kind: WidthKind,
): TorsoSlice | null {
  const band = profile.slices.filter((s) => s.y >= fromY && s.y <= toY);
  if (band.length === 0) return null;
  const raw = (slice: TorsoSlice) => (kind === 'outer' ? slice.outerWidthPx : slice.widthPx);
  let best = band[0];
  let bestWidth = widthAt(profile, best.y, 4, kind) ?? raw(best);
  for (const slice of band) {
    const width = widthAt(profile, slice.y, 4, kind) ?? raw(slice);
    if (better(width, bestWidth)) {
      best = slice;
      bestWidth = width;
    }
  }
  return best;
}

const MIN_SYMMETRY_ROWS = 10;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

/**
 * Left/right balance of the torso about its own midline. 1 means perfectly
 * even; real bodies land around 0.93–0.99.
 *
 * Two things are deliberately factored out. A *constant* offset between the
 * pose midline and the silhouette centre is a framing artefact — the subject
 * stood slightly off-axis, or the landmarks are biased a few pixels — so it is
 * fitted and removed. And the per-row ratios are combined with a median rather
 * than a mean, so a couple of bad matte rows cannot drag the whole figure down.
 *
 * The cost of removing the offset is that this measures asymmetry of *shape*,
 * not of position: a difference that is identical at every row is absorbed
 * along with the framing error, because from one frontal frame the two are not
 * distinguishable. What it does catch is the asymmetry that actually shows up
 * in a physique — one side fuller than the other across part of the torso.
 *
 * Returns null when too few rows were clean: a clipped row carries the clipping
 * asymmetry, not the body's, and reporting that would be inventing a finding.
 */
export function silhouetteSymmetry(profile: WidthProfile, keypoints: Keypoints): number | null {
  const rows = profile.slices.filter((s) => !s.armsMerged);
  if (rows.length < MIN_SYMMETRY_ROWS) return null;

  const drift = median(
    rows.map((slice) => (slice.leftPx + slice.rightPx) / 2 - torsoCenterX(keypoints, slice.y)),
  );

  const ratios = rows.map((slice) => {
    const center = torsoCenterX(keypoints, slice.y) + drift;
    const left = Math.max(0.5, center - slice.leftPx);
    const right = Math.max(0.5, slice.rightPx - center);
    return Math.min(left, right) / Math.max(left, right);
  });

  return median(ratios);
}
