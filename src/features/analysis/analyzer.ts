/**
 * Orchestrates the two-model pipeline. The inference backend is injected, so
 * the exact code that ships in the app is what the Node test harness exercises
 * against real photographs.
 */

import { letterbox, resizeRgba, toNchwFloat32, type RgbaImage } from './preprocess';
import { decodePose, frontality, torsoConfidence } from './pose';
import { buildWidthProfile, resampleMask } from './silhouette';
import { computeRatios, measureBody } from './measure';
import {
  assessQuality,
  buildRecommendations,
  classifyBodyType,
  estimateComposition,
  primeScore,
} from './score';
import { AnalysisError, type AlphaMask, type AnalysisResult, type ScanSubject } from './types';

export const POSE_INPUT_SIZE = 640;
export const MATTING_INPUT_SIZE = 512;

export interface TensorLike {
  data: Float32Array;
  dims: readonly number[];
}

export interface SessionLike {
  run(feeds: Record<string, TensorLike>): Promise<Record<string, TensorLike>>;
}

export interface AnalysisBackends {
  /** YOLOv8-pose: input `images` [1,3,640,640] → `output0` [1,56,8400]. */
  pose: SessionLike;
  /** MODNet: input `input` [1,3,H,W] → `output` [1,1,H,W]. */
  matting: SessionLike;
  /** Builds a backend-native tensor from planar float data. */
  createTensor(data: Float32Array, dims: number[]): TensorLike;
}

export interface AnalyzeOptions {
  image: RgbaImage;
  subject: ScanSubject;
  backends: AnalysisBackends;
  photoUri?: string;
  /** Injected for deterministic tests. */
  now?: () => number;
}

export async function analyzeImage({
  image,
  subject,
  backends,
  photoUri,
  now = Date.now,
}: AnalyzeOptions): Promise<AnalysisResult> {
  const detection = await detectPose(image, backends);
  if (!detection) {
    throw new AnalysisError('noPersonDetected', 'No person found in the frame.');
  }

  const confidence = torsoConfidence(detection.keypoints);
  if (confidence < 0.3) {
    throw new AnalysisError('poseIncomplete', 'Torso landmarks are not visible.');
  }

  const mask = await segmentPerson(image, backends);

  // The measured band is expressed relative to the subject's own torso rather
  // than to the frame, so it covers the same anatomy whether they fill the
  // picture or stand well back from the camera.
  const shoulderY = Math.min(detection.keypoints.leftShoulder.y, detection.keypoints.rightShoulder.y);
  const hipY = Math.max(detection.keypoints.leftHip.y, detection.keypoints.rightHip.y);
  const torsoLength = Math.max(1, hipY - shoulderY);

  const profile = buildWidthProfile(mask, detection.keypoints, {
    fromY: shoulderY - torsoLength * 0.12,
    // Far enough past the hips to catch the gluteal shelf that `measureBody`
    // searches for, without running down into the thighs.
    toY: hipY + torsoLength * 0.3,
  });

  if (profile.slices.length < 12) {
    throw new AnalysisError('segmentationFailed', 'Could not isolate the torso silhouette.');
  }

  const measurements = measureBody({ mask, profile, keypoints: detection.keypoints, subject });
  const ratios = computeRatios(measurements, profile, detection.keypoints, subject);

  const quality = assessQuality({
    symmetryUnavailable: ratios.symmetry == null,
    torsoConfidence: confidence,
    frontality: frontality(detection.keypoints),
    mergedRatio: profile.mergedRatio,
    fillRatio: (profile.bottomPx - profile.topPx) / image.height,
    cropped: profile.topPx <= 1 || profile.bottomPx >= image.height - 2,
  });

  return {
    createdAt: now(),
    primeScore: primeScore(ratios, subject.sex),
    measurements,
    ratios,
    bodyType: classifyBodyType(ratios, subject.sex),
    estimates: estimateComposition(measurements, ratios, subject),
    recommendations: buildRecommendations(ratios, subject.sex),
    quality,
    subject,
    detection,
    photoUri,
  };
}

async function detectPose(image: RgbaImage, backends: AnalysisBackends) {
  const { image: boxed, info } = letterbox(image, POSE_INPUT_SIZE);
  const input = toNchwFloat32(boxed);
  const feeds = {
    images: backends.createTensor(input, [1, 3, POSE_INPUT_SIZE, POSE_INPUT_SIZE]),
  };
  const output = await backends.pose.run(feeds);
  const tensor = output.output0 ?? Object.values(output)[0];
  const anchors = tensor.dims[tensor.dims.length - 1];
  return decodePose(tensor.data, info, { anchors, minScore: 0.45 });
}

async function segmentPerson(image: RgbaImage, backends: AnalysisBackends): Promise<AlphaMask> {
  // MODNet is fully convolutional but expects both sides to be multiples of 32.
  // Feeding the true aspect ratio keeps the matte from stretching the waist.
  const aspect = image.height / image.width;
  const width = MATTING_INPUT_SIZE;
  const height = Math.max(32, Math.round((MATTING_INPUT_SIZE * aspect) / 32) * 32);

  const resized = resizeRgba(image, width, height);
  const input = toNchwFloat32(resized, { mean: 0.5, std: 0.5 });
  const feeds = { input: backends.createTensor(input, [1, 3, height, width]) };

  const output = await backends.matting.run(feeds);
  const tensor = output.output ?? Object.values(output)[0];
  const modelMask: AlphaMask = { width, height, data: tensor.data as Float32Array };

  return resampleMask(modelMask, image.width, image.height);
}
