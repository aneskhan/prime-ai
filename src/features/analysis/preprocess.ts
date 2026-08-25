/**
 * Image → tensor helpers. Pure functions over RGBA byte buffers so they can be
 * exercised in Node against a decoded JPEG, and in the app against the buffer
 * produced by `jpeg-js` from an `expo-image-manipulator` result.
 */

export interface RgbaImage {
  width: number;
  height: number;
  /** RGBA, 8 bits per channel, row-major. */
  data: Uint8Array | Uint8ClampedArray;
}

export interface LetterboxInfo {
  /** Uniform scale applied to the source image. */
  scale: number;
  /** Padding added on the left/top, in destination pixels. */
  padX: number;
  padY: number;
  size: number;
}

/**
 * Nearest-neighbour box resize. Deliberately simple: the models downsample
 * heavily anyway and a separable bilinear pass costs more than it buys at these
 * sizes on a mid-range phone.
 */
export function resizeRgba(src: RgbaImage, width: number, height: number): RgbaImage {
  const out = new Uint8Array(width * height * 4);
  const xRatio = src.width / width;
  const yRatio = src.height / height;
  for (let y = 0; y < height; y += 1) {
    const sy = Math.min(src.height - 1, (y * yRatio) | 0);
    const srcRow = sy * src.width * 4;
    const dstRow = y * width * 4;
    for (let x = 0; x < width; x += 1) {
      const sx = Math.min(src.width - 1, (x * xRatio) | 0);
      const s = srcRow + sx * 4;
      const d = dstRow + x * 4;
      out[d] = src.data[s];
      out[d + 1] = src.data[s + 1];
      out[d + 2] = src.data[s + 2];
      out[d + 3] = src.data[s + 3];
    }
  }
  return { width, height, data: out };
}

/**
 * Resize preserving aspect ratio into a square canvas, padding with grey.
 * YOLO was trained on letterboxed input, so squashing the aspect ratio here
 * measurably shifts keypoints on tall portrait frames.
 */
export function letterbox(src: RgbaImage, size: number): { image: RgbaImage; info: LetterboxInfo } {
  const scale = Math.min(size / src.width, size / src.height);
  const w = Math.max(1, Math.round(src.width * scale));
  const h = Math.max(1, Math.round(src.height * scale));
  const padX = Math.floor((size - w) / 2);
  const padY = Math.floor((size - h) / 2);

  const resized = resizeRgba(src, w, h);
  const data = new Uint8Array(size * size * 4).fill(114);
  for (let y = 0; y < h; y += 1) {
    const from = y * w * 4;
    const to = ((y + padY) * size + padX) * 4;
    data.set(resized.data.subarray(from, from + w * 4), to);
  }
  for (let i = 3; i < data.length; i += 4) data[i] = 255;

  return { image: { width: size, height: size, data }, info: { scale, padX, padY, size } };
}

/** Map a point from letterboxed model space back to source-image pixels. */
export function unletterbox(x: number, y: number, info: LetterboxInfo): { x: number; y: number } {
  return { x: (x - info.padX) / info.scale, y: (y - info.padY) / info.scale };
}

export interface NchwOptions {
  /** Subtracted from the 0..1 channel value. */
  mean?: number;
  /** The result is divided by this after mean subtraction. */
  std?: number;
}

/** RGBA bytes → planar float32 NCHW, dropping alpha. */
export function toNchwFloat32(image: RgbaImage, options: NchwOptions = {}): Float32Array {
  const { mean = 0, std = 1 } = options;
  const { width, height, data } = image;
  const plane = width * height;
  const out = new Float32Array(plane * 3);
  for (let i = 0, p = 0; p < plane; p += 1, i += 4) {
    out[p] = (data[i] / 255 - mean) / std;
    out[plane + p] = (data[i + 1] / 255 - mean) / std;
    out[2 * plane + p] = (data[i + 2] / 255 - mean) / std;
  }
  return out;
}
