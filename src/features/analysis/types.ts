/**
 * Domain types for the on-device body-proportion analysis pipeline.
 *
 * The pipeline is deliberately split into pure data structures (this file),
 * pure functions (pose/silhouette/measure/score) and a thin runtime shell
 * (analyzer.ts) that owns the ONNX sessions. Only the shell touches native
 * modules, which keeps the whole analysis testable in plain Node.
 */

/** COCO-17 keypoint order produced by YOLOv8-pose. */
export const KEYPOINT_NAMES = [
  'nose',
  'leftEye',
  'rightEye',
  'leftEar',
  'rightEar',
  'leftShoulder',
  'rightShoulder',
  'leftElbow',
  'rightElbow',
  'leftWrist',
  'rightWrist',
  'leftHip',
  'rightHip',
  'leftKnee',
  'rightKnee',
  'leftAnkle',
  'rightAnkle',
] as const;

export type KeypointName = (typeof KEYPOINT_NAMES)[number];

export interface Keypoint {
  /** Pixel coordinates in the source image space. */
  x: number;
  y: number;
  /** Model confidence in [0, 1]. */
  score: number;
}

export type Keypoints = Record<KeypointName, Keypoint>;

export interface PersonDetection {
  keypoints: Keypoints;
  /** Bounding box in source image pixels. */
  box: { x: number; y: number; width: number; height: number };
  score: number;
}

/** Grayscale foreground probability map, row-major, values in [0, 1]. */
export interface AlphaMask {
  width: number;
  height: number;
  data: Float32Array;
}

/** Sex is required for several published estimators (RFM, WHR thresholds). */
export type Sex = 'male' | 'female';

export interface ScanSubject {
  sex: Sex;
  /** Standing height in centimetres — the only real-world scale reference. */
  heightCm: number;
  /** Optional; improves nothing today but is stored alongside the scan. */
  weightKg?: number;
  birthYear?: number;
}

/** A horizontal slice through the torso, isolated from the arms. */
export interface TorsoSlice {
  /** Row in source-image pixels. */
  y: number;
  /** Torso width in pixels after the arms have been clipped away. */
  widthPx: number;
  /** Torso edges after clipping. */
  leftPx: number;
  rightPx: number;
  /** Full silhouette run before clipping — this is what shoulder width needs. */
  outerWidthPx: number;
  outerLeftPx: number;
  outerRightPx: number;
  /** True when the row needed arm clipping, i.e. the limbs touched the torso. */
  armsMerged: boolean;
}

export interface WidthProfile {
  slices: TorsoSlice[];
  /** Rows where the arms were naturally separated and no clipping was needed. */
  cleanRows: number;
  /** Topmost foreground row (crown of the head). */
  topPx: number;
  /** Bottommost foreground row (soles). */
  bottomPx: number;
  /** Fraction of torso rows where arms could not be separated. */
  mergedRatio: number;
}

export interface SiteMeasurement {
  /** Silhouette width at the site, in centimetres. */
  widthCm: number;
  /** Estimated circumference at the site, in centimetres. */
  circumferenceCm: number;
  /** Source-image row the measurement was taken at. */
  yPx: number;
}

export interface BodyMeasurements {
  shoulders: SiteMeasurement;
  chest: SiteMeasurement;
  waist: SiteMeasurement;
  hips: SiteMeasurement;
  /** Pixels-per-centimetre derived from the subject's stated height. */
  pxPerCm: number;
  /** Detected standing height in pixels (crown to sole). */
  bodyHeightPx: number;
}

export interface BodyRatios {
  /** Shoulder circumference ÷ waist circumference. The "V-taper". */
  shoulderToWaist: number;
  /** Chest ÷ waist. */
  chestToWaist: number;
  /** Waist ÷ hips. Classic WHR. */
  waistToHip: number;
  /** Waist ÷ height. Best single-number health proxy. */
  waistToHeight: number;
  /**
   * Left/right balance across the torso, 0..1, or null when the arms were
   * fused for too many rows to judge it honestly.
   */
  symmetry: number | null;
  /** Vertical alignment of head over pelvis, 0..1. */
  posture: number;
}

export type BodyTypeId =
  | 'invertedTriangle'
  | 'hourglass'
  | 'rectangle'
  | 'triangle'
  | 'oval';

export interface BodyTypeResult {
  id: BodyTypeId;
  /** True when the silhouette sits inside the athletic "Prime" band. */
  isPrime: boolean;
}

export type RecommendationId =
  | 'narrowWaist'
  | 'widenShoulders'
  | 'buildChest'
  | 'improvePosture'
  | 'fixSymmetry'
  | 'addLowerBody'
  | 'maintain';

export interface Recommendation {
  id: RecommendationId;
  /** Higher first. */
  weight: number;
}

export interface Estimates {
  /** Relative Fat Mass (Woolcott & Bergman, 2018), in percent. */
  bodyFatPercent: number;
  /** ±band around the point estimate, in percentage points. */
  bodyFatBand: number;
  /** Proportion-derived muscularity index, 0..100. Not a mass in kg. */
  muscleIndex: number;
}

/** How much the result can be trusted, and why. */
export interface AnalysisQuality {
  /** 0..1 overall. */
  score: number;
  warnings: AnalysisWarning[];
}

export type AnalysisWarning =
  | 'lowKeypointConfidence'
  | 'armsTouchingTorso'
  | 'symmetryUnavailable'
  | 'bodyCropped'
  | 'notFacingCamera'
  | 'smallSubject';

export interface AnalysisResult {
  /** Milliseconds since epoch. */
  createdAt: number;
  /** 0..10, one decimal place. */
  primeScore: number;
  measurements: BodyMeasurements;
  ratios: BodyRatios;
  bodyType: BodyTypeResult;
  estimates: Estimates;
  recommendations: Recommendation[];
  quality: AnalysisQuality;
  subject: ScanSubject;
  detection: PersonDetection;
  /** Local file URI of the captured frame, if it was kept. */
  photoUri?: string;
}

export class AnalysisError extends Error {
  constructor(
    public readonly code:
      | 'noPersonDetected'
      | 'poseIncomplete'
      | 'segmentationFailed'
      | 'modelLoadFailed'
      | 'imageDecodeFailed',
    message: string,
  ) {
    super(message);
    this.name = 'AnalysisError';
  }
}
