/**
 * Device-side shell around the analysis core: it owns the ONNX sessions, turns
 * a captured photo into an RGBA buffer, and hands both to `analyzeImage`.
 *
 * Everything here is platform code. The maths lives in the sibling modules and
 * never imports react-native, which is what lets `tools/validate.ts` run the
 * identical pipeline under Node.
 */

import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';

import { analyzeImage, type AnalysisBackends, type SessionLike } from './analyzer';
import type { RgbaImage } from './preprocess';
import { AnalysisError, type AnalysisResult, type ScanSubject } from './types';

/**
 * The matting model runs at 512 on its short edge, and the mask is what every
 * girth is measured from, so decoding the source any larger than that buys
 * precision the mask does not have — while costing a lot of JS decode time.
 */
const SOURCE_SHORT_EDGE = 512;

const MODEL_SOURCES = {
  pose: require('../../../assets/models/pose.onnx'),
  matting: require('../../../assets/models/matting.onnx'),
} as const;

type ModelName = keyof typeof MODEL_SOURCES;

let backendsPromise: Promise<AnalysisBackends> | null = null;

/**
 * onnxruntime-react-native cannot build a session from an ArrayBuffer, only
 * from a path, so bundled models are materialised into the asset cache first.
 */
async function resolveModelPath(name: ModelName): Promise<string> {
  const asset = Asset.fromModule(MODEL_SOURCES[name]);
  if (!asset.localUri) await asset.downloadAsync();

  const uri = asset.localUri ?? asset.uri;
  if (!uri) throw new AnalysisError('modelLoadFailed', `Model ${name} has no local URI.`);

  // The native runtime wants a filesystem path, not a URI.
  return uri.startsWith('file://') ? decodeURIComponent(uri.slice('file://'.length)) : uri;
}

function wrapSession(session: InferenceSession): SessionLike {
  return {
    async run(feeds) {
      const output = await session.run(feeds as never);
      const mapped: Record<string, { data: Float32Array; dims: readonly number[] }> = {};
      for (const name of session.outputNames) {
        const tensor = output[name];
        if (!tensor) continue;
        mapped[name] = { data: tensor.data as Float32Array, dims: tensor.dims };
      }
      return mapped;
    },
  };
}

/**
 * Loads both models once per process. Roughly 17 MB of weights and a few
 * hundred milliseconds, so callers should warm this during onboarding rather
 * than on the shutter press.
 */
export function loadBackends(): Promise<AnalysisBackends> {
  if (!backendsPromise) {
    backendsPromise = (async () => {
      try {
        const [posePath, mattingPath] = await Promise.all([
          resolveModelPath('pose'),
          resolveModelPath('matting'),
        ]);
        const [pose, matting] = await Promise.all([
          InferenceSession.create(posePath),
          InferenceSession.create(mattingPath),
        ]);
        return {
          pose: wrapSession(pose),
          matting: wrapSession(matting),
          createTensor: (data, dims) => new Tensor('float32', data, dims) as never,
        } satisfies AnalysisBackends;
      } catch (error) {
        // Clear the cache so a later attempt can retry instead of replaying the
        // rejected promise forever.
        backendsPromise = null;
        throw new AnalysisError('modelLoadFailed', String(error));
      }
    })();
  }
  return backendsPromise;
}

/** True once the models are resident, so the UI can skip the warming state. */
export function areBackendsReady(): boolean {
  return backendsPromise !== null;
}

/**
 * Normalises a captured or picked photo into a raw RGBA buffer.
 *
 * `expo-image-manipulator` applies the EXIF orientation while resizing, which
 * matters: a photo written face-up by the camera would otherwise arrive rotated
 * and every "row" would cut across the body diagonally.
 */
export async function decodePhoto(uri: string): Promise<RgbaImage> {
  try {
    // Decode once. The resize chains off the rendered `ImageRef` rather than
    // the URI, so the full-resolution frame is not read from disk a second time
    // — on a 12 MP camera photo that second decode is the dominant cost.
    const probe = await ImageManipulator.manipulate(uri).renderAsync();

    const scale = SOURCE_SHORT_EDGE / Math.min(probe.width, probe.height);
    const rendered =
      scale >= 1
        ? probe
        : await ImageManipulator.manipulate(probe)
            .resize({
              width: Math.round(probe.width * scale),
              height: Math.round(probe.height * scale),
            })
            .renderAsync();

    const saved = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.92,
    });

    const bytes = await new File(saved.uri).bytes();
    const decoded = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true });

    return { width: decoded.width, height: decoded.height, data: decoded.data };
  } catch (error) {
    if (error instanceof AnalysisError) throw error;
    throw new AnalysisError('imageDecodeFailed', String(error));
  }
}

export interface RunAnalysisOptions {
  photoUri: string;
  subject: ScanSubject;
  /** Reports coarse progress so the analysing screen can move. */
  onStage?: (stage: AnalysisStage) => void;
}

export type AnalysisStage = 'loadingModels' | 'decoding' | 'analysing' | 'done';

export async function runAnalysis({
  photoUri,
  subject,
  onStage,
}: RunAnalysisOptions): Promise<AnalysisResult> {
  onStage?.('loadingModels');
  const backends = await loadBackends();

  onStage?.('decoding');
  const image = await decodePhoto(photoUri);

  onStage?.('analysing');
  const result = await analyzeImage({ image, subject, backends, photoUri });

  onStage?.('done');
  return result;
}
