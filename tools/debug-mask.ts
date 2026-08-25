import fs from 'node:fs';
import jpeg from 'jpeg-js';
import * as ort from 'onnxruntime-web';
import { resizeRgba, toNchwFloat32 } from '../src/features/analysis/preprocess';

ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';

async function main(){
const decoded = jpeg.decode(fs.readFileSync(process.argv[2] ?? 'tools/test-body.jpg'), { useTArray: true });
const image = { width: decoded.width, height: decoded.height, data: decoded.data };
console.log('image', image.width, image.height);

const s = await ort.InferenceSession.create(fs.readFileSync('assets/models/matting.onnx'), { executionProviders: ['wasm'] });

const aspect = image.height / image.width;
const width = 512;
const height = Math.max(32, Math.round((512 * aspect) / 32) * 32);
console.log('model input', width, height);

const resized = resizeRgba(image, width, height);
const input = toNchwFloat32(resized, { mean: 0.5, std: 0.5 });
const out = await s.run({ input: new ort.Tensor('float32', input, [1, 3, height, width]) } as never);
const t = out[s.outputNames[0]];
console.log('output dims', t.dims, 'len', (t.data as Float32Array).length);
const d = t.data as Float32Array;
let min = Infinity, max = -Infinity, sum = 0, fg = 0;
for (const v of d) { if (v < min) min = v; if (v > max) max = v; sum += v; if (v >= 0.5) fg++; }
console.log('alpha min/max/mean', min.toFixed(3), max.toFixed(3), (sum / d.length).toFixed(3), 'fg%', (100 * fg / d.length).toFixed(1));

// dump as grayscale jpeg for eyeballing
const oh = t.dims[2] as number, ow = t.dims[3] as number;
const rgba = Buffer.alloc(ow * oh * 4);
for (let i = 0; i < ow * oh; i++) { const v = Math.round(Math.max(0, Math.min(1, d[i])) * 255); rgba[i*4]=v; rgba[i*4+1]=v; rgba[i*4+2]=v; rgba[i*4+3]=255; }
fs.writeFileSync('tools/out-mask.jpg', jpeg.encode({ data: rgba, width: ow, height: oh }, 90).data);
console.log('wrote tools/out-mask.jpg', ow, oh);

}
main().catch(e=>{console.error(e);process.exit(1)});
