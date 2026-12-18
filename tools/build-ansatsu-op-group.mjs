#!/usr/bin/env node
// 由官方立繪拼出〈青春…サツバツ論！〉的群像主視覺
// （assets/ref/ansatsu/group-op.png，1920×1080）。
//
// 這首歌是「暗殺教室」第一期 OP，主視覺用唱片封面的黃黑配色：
// 炭黑的底往上是夕陽般的黃，殺せんせー在正中間，3年E組五人在兩側。
// pv.js 的 ARTS.ansatsuOp 用它做 Ken Burns 運鏡；
// 臉部座標由切圖的 headX/headY 換算後印出。
//
// 用法：node tools/build-ansatsu-op-group.mjs
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAST = path.join(ROOT, 'assets/ref/cast');
const OUT = path.join(ROOT, 'assets/ref/ansatsu/group-op.png');
const W = 1920, H = 1080, PAD = 16;

function load(file) {
  const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).toString().trim().split(',').map(Number);
  const rgba = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], {maxBuffer: 1 << 30});
  return {w, h, rgba};
}
function savePng(file, w, h, rgba) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-compression_level', '9', file], {input: rgba});
}

const cast = JSON.parse(fs.readFileSync(path.join(CAST, 'cast.json'), 'utf8'));
const students = cast.ansatsu;
const koro = cast.ansatsuKoro?.[0];
if (!students || students.length !== 5) throw new Error('cast.json 的 ansatsu 不是 5 位，請先執行 tools/register-ansatsu-cast.py');
if (!koro) throw new Error('cast.json 沒有 ansatsuKoro，請先執行 tools/register-ansatsu-koro-cast.py');

const canvas = Buffer.alloc(W * H * 4);
// 唱片封面的黃黑：底是炭黑，往上翻成夕陽黃，中間一盞暖光
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const v = y / H, o = (y * W + x) * 4;
  const dx = (x - W / 2) / (W / 2), dy = (y - H * .40) / (H / 2), d = Math.min(1, Math.hypot(dx, dy));
  const glow = Math.pow(1 - d, 2.6);
  canvas[o] = Math.round(22 * (1 - v) + 236 * v + 26 * glow);
  canvas[o + 1] = Math.round(18 * (1 - v) + 188 * v + 20 * glow);
  canvas[o + 2] = Math.round(12 * (1 - v) + 74 * v + 10 * glow);
  canvas[o + 3] = 255;
}
// 角落壓暗
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const o = (y * W + x) * 4, dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2);
  const k = 1 - .5 * Math.min(1, Math.hypot(dx, dy)) ** 3;
  for (let c = 0; c < 3; c++) canvas[o + c] = Math.round(canvas[o + c] * k);
}

// 從左到右：渚、茅野、業、殺せんせー、磯貝、前原
const plan = [
  {meta: students[0], height: 900},
  {meta: students[1], height: 880},
  {meta: students[2], height: 940},
  {meta: koro, height: 620},
  {meta: students[3], height: 920},
  {meta: students[4], height: 940},
];

const faces = [];
const figs = plan.map(p => {
  const {w: iw, h: ih, rgba} = load(path.join(CAST, p.meta.file));
  const k = p.height / ih, dw = Math.round(iw * k), dh = p.height;
  return {...p, iw, ih, rgba, k, dw, dh};
});
// 六個一起排會超出畫面：整組等比例縮到放得下為止
const gap = 14;
const natural = figs.reduce((a, f) => a + f.dw, 0) + gap * (figs.length - 1);
const s = Math.min(1, (W - 70) / natural);
figs.forEach(f => {
  f.k *= s;
  f.dw = Math.round(f.iw * f.k);
  f.dh = Math.round(f.ih * f.k);
});
const used = figs.reduce((a, f) => a + f.dw, 0);
const gapPx = Math.max(8, Math.round((W - 80 - used) / Math.max(1, figs.length - 1)));
let cursor = Math.round((W - used - gapPx * (figs.length - 1)) / 2);

figs.forEach(({meta, iw, ih, rgba, k, dw, dh}) => {
  const left = cursor, top = Math.round(H - PAD - dh);
  cursor += dw + gapPx;
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
    const sx = Math.min(iw - 1, Math.floor(x / k)), sy = Math.min(ih - 1, Math.floor(y / k));
    const so = (sy * iw + sx) * 4, a = rgba[so + 3] / 255;
    if (!a) continue;
    const tx = left + x, ty = top + y;
    if (tx < 0 || tx >= W || ty < 0 || ty >= H) continue;
    const to = (ty * W + tx) * 4;
    for (let c = 0; c < 3; c++) canvas[to + c] = Math.round(rgba[so + c] * a + canvas[to + c] * (1 - a));
    canvas[to + 3] = 255;
  }
  // headY 是頭頂往下 10.5% 的位置，鏡頭對臉再往下移一點
  faces.push([Math.round(left + meta.headX * k), Math.round(top + meta.headY * k + dh * .05)]);
});
savePng(OUT, W, H, canvas);
console.log(`已輸出 ${path.relative(ROOT, OUT)}`);
console.log('faces: [' + faces.map(f => `[${f[0]}, ${f[1]}]`).join(', ') + ']');
