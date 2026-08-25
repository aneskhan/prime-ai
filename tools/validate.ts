/**
 * Node harness that runs the shipped analysis pipeline against real photos via
 * the ONNX Runtime WASM backend. Same modules, same maths as the app — only the
 * session factory differs.
 *
 *   npx tsx tools/validate.ts tools/test-body.jpg 183 male
 */

import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import * as ort from 'onnxruntime-web';

import { analyzeImage, type AnalysisBackends, type SessionLike } from '../src/features/analysis/analyzer';
import type { RgbaImage } from '../src/features/analysis/preprocess';
import type { Sex } from '../src/features/analysis/types';
import { scoreComponents } from '../src/features/analysis/score';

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

async function main() {
  const [file, heightArg, sexArg] = process.argv.slice(2);
  const imagePath = file ?? 'tools/test-body.jpg';
  const heightCm = Number(heightArg ?? 183);
  const sex = (sexArg ?? 'male') as Sex;

  const decoded = jpeg.decode(fs.readFileSync(imagePath), { useTArray: true });
  const image: RgbaImage = { width: decoded.width, height: decoded.height, data: decoded.data };

  const [pose, matting] = await Promise.all([
    loadSession(path.join('assets/models/pose.onnx')),
    loadSession(path.join('assets/models/matting.onnx')),
  ]);

  const backends: AnalysisBackends = {
    pose,
    matting,
    createTensor: (data, dims) => new ort.Tensor('float32', data, dims) as never,
  };

  const started = Date.now();
  const result = await analyzeImage({ image, subject: { sex, heightCm }, backends });
  const elapsed = Date.now() - started;

  const m = result.measurements;
  const r = result.ratios;
  const fmt = (n: number, d = 1) => n.toFixed(d);

  console.log(`\nimage        ${imagePath} (${image.width}x${image.height})`);
  console.log(`subject      ${sex}, ${heightCm} cm`);
  console.log(`elapsed      ${elapsed} ms\n`);
  console.log(`detection    score=${fmt(result.detection.score, 2)} px/cm=${fmt(m.pxPerCm, 2)} bodyH=${m.bodyHeightPx}px`);
  console.log(`quality      ${fmt(result.quality.score, 2)}  warnings=[${result.quality.warnings.join(', ')}]\n`);
  console.log('girths (cm)  shoulders=%s chest=%s waist=%s hips=%s',
    fmt(m.shoulders.circumferenceCm), fmt(m.chest.circumferenceCm),
    fmt(m.waist.circumferenceCm), fmt(m.hips.circumferenceCm));
  console.log('widths (cm)  shoulders=%s chest=%s waist=%s hips=%s',
    fmt(m.shoulders.widthCm), fmt(m.chest.widthCm), fmt(m.waist.widthCm), fmt(m.hips.widthCm));
  console.log('rows  (px)   shoulders=%d chest=%d waist=%d hips=%d\n',
    Math.round(m.shoulders.yPx), Math.round(m.chest.yPx), Math.round(m.waist.yPx), Math.round(m.hips.yPx));
  console.log('ratios       S/W=%s  C/W=%s  W/H=%s  W/Ht=%s  sym=%s  posture=%s',
    fmt(r.shoulderToWaist, 2), fmt(r.chestToWaist, 2), fmt(r.waistToHip, 2),
    fmt(r.waistToHeight, 3), r.symmetry == null ? 'n/a' : fmt(r.symmetry, 3), fmt(r.posture, 2));
  console.log('components   %s', JSON.stringify(
    Object.fromEntries(Object.entries(scoreComponents(r, sex)).map(([k, v]) => [k, Number(v.toFixed(2))]))));
  console.log('\nPRIME SCORE  %s / 10   type=%s%s',
    fmt(result.primeScore), result.bodyType.id, result.bodyType.isPrime ? ' (Prime)' : '');
  console.log('estimates    bodyFat=%s%%±%s  muscleIndex=%d',
    fmt(result.estimates.bodyFatPercent), result.estimates.bodyFatBand, result.estimates.muscleIndex);
  console.log('advice       %s\n', result.recommendations.map((x) => `${x.id}(${x.weight.toFixed(2)})`).join(', '));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
