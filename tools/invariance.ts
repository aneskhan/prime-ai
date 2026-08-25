/**
 * Invariance checks against a real photograph.
 *
 * The analysis must not care how the subject happens to be framed. Mirroring
 * the image swaps left and right; downscaling changes every pixel count. Both
 * should leave the reported ratios essentially unchanged, because ratios are
 * what the score is built from. A regression here means the pipeline has picked
 * up a dependence on framing rather than on the body.
 *
 *   npx tsx tools/invariance.ts tools/test-body.jpg 183 male
 */

import fs from 'node:fs';
import jpeg from 'jpeg-js';
import * as ort from 'onnxruntime-web';

import { analyzeImage, type AnalysisBackends, type SessionLike } from '../src/features/analysis/analyzer';
import { resizeRgba, type RgbaImage } from '../src/features/analysis/preprocess';
import type { AnalysisResult, Sex } from '../src/features/analysis/types';

ort.env.wasm.numThreads = 1;
ort.env.logLevel = 'error';

async function loadSession(file: string): Promise<SessionLike> {
  const session = await ort.InferenceSession.create(fs.readFileSync(file), {
    executionProviders: ['wasm'],
  });
  return {
    async run(feeds) {
      const out = await session.run(feeds as never);
      const mapped: Record<string, { data: Float32Array; dims: readonly number[] }> = {};
      for (const [key, value] of Object.entries(out)) {
        mapped[key] = { data: value.data as Float32Array, dims: value.dims };
      }
      return mapped;
    },
  };
}

function mirror(image: RgbaImage): RgbaImage {
  const { width, height, data } = image;
  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const s = (y * width + x) * 4;
      const d = (y * width + (width - 1 - x)) * 4;
      out[d] = data[s];
      out[d + 1] = data[s + 1];
      out[d + 2] = data[s + 2];
      out[d + 3] = data[s + 3];
    }
  }
  return { width, height, data: out };
}

/** Pastes the subject into a larger canvas so it fills less of the frame. */
function padCanvas(image: RgbaImage, factor: number): RgbaImage {
  const width = Math.round(image.width * factor);
  const height = Math.round(image.height * factor);
  const out = new Uint8Array(width * height * 4).fill(240);
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  const offX = Math.floor((width - image.width) / 2);
  const offY = Math.floor((height - image.height) / 2);
  for (let y = 0; y < image.height; y += 1) {
    const from = y * image.width * 4;
    const to = ((y + offY) * width + offX) * 4;
    out.set(image.data.subarray(from, from + image.width * 4), to);
  }
  return { width, height, data: out };
}

const PASS = '  ok ';
const FAIL = ' FAIL';

async function main() {
  const [file, heightArg, sexArg] = process.argv.slice(2);
  const heightCm = Number(heightArg ?? 183);
  const sex = (sexArg ?? 'male') as Sex;

  const decoded = jpeg.decode(fs.readFileSync(file ?? 'tools/test-body.jpg'), { useTArray: true });
  const base: RgbaImage = { width: decoded.width, height: decoded.height, data: decoded.data };

  const [pose, matting] = await Promise.all([
    loadSession('assets/models/pose.onnx'),
    loadSession('assets/models/matting.onnx'),
  ]);
  const backends: AnalysisBackends = {
    pose,
    matting,
    createTensor: (data, dims) => new ort.Tensor('float32', data, dims) as never,
  };

  const run = (image: RgbaImage) => analyzeImage({ image, subject: { sex, heightCm }, backends });

  const variants: Array<[string, RgbaImage]> = [
    ['baseline', base],
    ['mirrored', mirror(base)],
    ['downscaled 0.7x', resizeRgba(base, Math.round(base.width * 0.7), Math.round(base.height * 0.7))],
    ['padded 1.4x frame', padCanvas(base, 1.4)],
  ];

  const results: Array<[string, AnalysisResult]> = [];
  for (const [name, image] of variants) {
    results.push([name, await run(image)]);
  }

  const row = (cells: string[]) =>
    cells[0].padEnd(20) + cells.slice(1).map((c) => c.padStart(8)).join('');

  console.log('\n' + row(['variant', 'score', 'S/W', 'C/W', 'W/H', 'W/Ht']));
  for (const [name, r] of results) {
    console.log(
      row([
        name,
        r.primeScore.toFixed(1),
        r.ratios.shoulderToWaist.toFixed(2),
        r.ratios.chestToWaist.toFixed(2),
        r.ratios.waistToHip.toFixed(2),
        r.ratios.waistToHeight.toFixed(3),
      ]),
    );
  }

  const [, baseline] = results[0];
  // Tolerances are deliberately loose: resampling genuinely moves the matte
  // edge by a pixel or two, which at these body sizes is a few millimetres.
  const limits: Array<[string, (r: AnalysisResult) => number, number]> = [
    ['primeScore', (r) => r.primeScore, 0.6],
    ['shoulderToWaist', (r) => r.ratios.shoulderToWaist, 0.12],
    ['chestToWaist', (r) => r.ratios.chestToWaist, 0.12],
    ['waistToHip', (r) => r.ratios.waistToHip, 0.06],
    ['waistToHeight', (r) => r.ratios.waistToHeight, 0.025],
  ];

  let failures = 0;
  console.log('\ndeviation from baseline');
  for (const [name, result] of results.slice(1)) {
    for (const [label, pick, tolerance] of limits) {
      const delta = Math.abs(pick(result) - pick(baseline));
      const ok = delta <= tolerance;
      if (!ok) failures += 1;
      console.log(
        `${ok ? PASS : FAIL} ${name.padEnd(18)} ${label.padEnd(18)} ` +
          `Δ=${delta.toFixed(3).padStart(6)} (limit ${tolerance.toFixed(3)})`,
      );
    }
  }

  console.log(failures === 0 ? '\nall invariance checks passed\n' : `\n${failures} check(s) failed\n`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
