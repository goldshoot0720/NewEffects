#!/usr/bin/env node
// 「図書館戦争」官方主視覺的清理與角色切圖。
//
// 2008 年官方網站的主視覺（img/index/mainvisual.jpg）下方疊了一塊半透明灰面板
// 「更新情報」，面板本身是純灰 (127,127,127)，角色畫在面板之上，所以面板蓋住
// 的只有白背景、陰影與那行文字。先把面板底色與文字換回白，再把七位角色
// 從白底上切出來，輸出 assets/ref/cast/toshokan-N.png 與 cast.json 的 toshokan 群組。
//
// 用法：node tools/build-toshokan-art.mjs
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/toshokan');
const CAST = path.join(ROOT, 'assets/ref/cast');
const SRC = path.join(REF, 'keyvisual.jpg');       // 官方主視覺（800×769）
const MAX_H = 1200;

const probe = file => execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).toString().trim().split(',').map(Number);
function load(file) {
  const [w, h] = probe(file);
  const rgba = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], {maxBuffer: 1 << 30});
  return {w, h, rgba};
}
const savePng = (file, w, h, rgba) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-compression_level', '9', file], {input: rgba});

// 雙線性縮圖（線稿用最近鄰會出鋸齒）。
function scale(rgba, w, h, tw, th) {
  const out = Buffer.alloc(tw * th * 4);
  for (let y = 0; y < th; y++) {
    const sy = (y + .5) * h / th - .5;
    const y0 = Math.max(0, Math.floor(sy)), y1 = Math.min(h - 1, y0 + 1);
    const fy = Math.max(0, Math.min(1, sy - y0));
    for (let x = 0; x < tw; x++) {
      const sx = (x + .5) * w / tw - .5;
      const x0 = Math.max(0, Math.floor(sx)), x1 = Math.min(w - 1, x0 + 1);
      const fx = Math.max(0, Math.min(1, sx - x0));
      const o = (y * tw + x) * 4;
      for (let c = 0; c < 4; c++) {
        const p00 = rgba[(y0 * w + x0) * 4 + c], p01 = rgba[(y0 * w + x1) * 4 + c];
        const p10 = rgba[(y1 * w + x0) * 4 + c], p11 = rgba[(y1 * w + x1) * 4 + c];
        out[o + c] = Math.round((p00 * (1 - fx) + p01 * fx) * (1 - fy) + (p10 * (1 - fx) + p11 * fx) * fy);
      }
    }
  }
  return out;
}

fs.mkdirSync(REF, {recursive: true});
fs.mkdirSync(CAST, {recursive: true});

// ---- 1. 去掉「更新情報」面板 -------------------------------------------------
{
  const {w, h, rgba} = load(SRC);
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4;
    if (rgba[o] === 127 && rgba[o + 1] === 127 && rgba[o + 2] === 127) {
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  console.log(`面板範圍 x=${x0}..${x1} y=${y0}..${y1}`);
  // 面板底色、文字與底線都是灰階且偏亮，換回白；角色的深色像素（靴子、影子）不動。
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const o = (y * w + x) * 4;
    const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn <= 12 && r >= 96) {
      rgba[o] = rgba[o + 1] = rgba[o + 2] = 255;
      if (rgba[o + 3] < 255) rgba[o + 3] = 255;
    }
  }
  savePng(path.join(REF, 'keyvisual.png'), w, h, rgba);
  console.log(`→ assets/ref/toshokan/keyvisual.png（${w}x${h}）`);
}

// ---- 2. 六位角色的切圖 ------------------------------------------------------
// 索引順序對應 cast.json 的 toshokan 群組；主唱（笠原郁）放第一位。
// head 是官方主視覺裡的頭部範圍（先標記，誰都搶不走），column 是左右分界，
// front 越大越前面：前面的人先擴張，會把後面被擋住的像素留在自己身上。
const MEMBERS = [
  {name: '笠原郁', cv: '井上麻里奈', head: [364, 88], box: [344, 88, 384, 138], column: [318, 396], front: 6},
  {name: '柴崎麻子', cv: '沢城みゆき', head: [285, 122], box: [258, 116, 306, 176], column: [225, 322], front: 2},
  {name: '玄田竜助', cv: '鈴森勘司', head: [414, 84], box: [392, 82, 444, 134], column: [392, 470], front: 1},
  {name: '小牧幹久', cv: '石田彰', head: [158, 100], box: [126, 100, 180, 168], column: [0, 225], front: 4},
  {name: '堂上篤', cv: '前野智昭', head: [514, 105], box: [486, 104, 542, 172], column: [470, 566], front: 5},
  {name: '手塚光', cv: '鈴木達央', head: [619, 95], box: [594, 94, 644, 162], column: [566, 799], front: 3},
];

const {w, h, rgba} = load(path.join(REF, 'keyvisual.png'));

// 白底：從邊界往內填背景（只有從畫面邊界連得到的純白才算背景，
// 角色身上的白襯衫被線稿包住，不會被挖掉）。
const bg = new Uint8Array(w * h);
{
  const q = new Int32Array(w * h);
  let qh = 0, qt = 0;
  const isBg = i => {
    const o = i * 4;
    const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    return mn > 249 && mx - mn < 6;
  };
  const seed = i => { if (!bg[i] && isBg(i)) { bg[i] = 1; q[qt++] = i; } };
  for (let x = 0; x < w; x++) { for (let y = 0; y < 8; y++) seed(y * w + x); for (let y = h - 8; y < h; y++) seed(y * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (qh < qt) {
    const i = q[qh++], x = i % w, y = (i - x) / w;
    if (x > 0) seed(i - 1); if (x < w - 1) seed(i + 1);
    if (y > 0) seed(i - w); if (y < h - 1) seed(i + w);
  }
}

// 先把每個人的頭部框標給自己，後面的擴張就不會把別人的臉算走。
const label = new Int32Array(w * h).fill(-1);
const cellOf = new Int32Array(w).fill(-1);
{
  // 欄位重疊時由前面的人優先：郁擋在玄田前面，欄位邊界就歸郁。
  const byFront = MEMBERS.map((m, k) => k).sort((a, b) => MEMBERS[b].front - MEMBERS[a].front);
  for (const k of byFront) {
    for (let x = MEMBERS[k].column[0]; x <= MEMBERS[k].column[1]; x++) {
      if (cellOf[x] < 0) cellOf[x] = k;
    }
  }
}

{
  const q = new Int32Array(w * h);
  let qt = 0;
  MEMBERS.forEach((m, k) => {
    const [x0, y0, x1, y1] = m.box;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      if (i < 0 || i >= w * h || bg[i] || label[i] >= 0) continue;
      label[i] = k; q[qt++] = i;
    }
  });
  // 由前到後處理：前面的人先把自己的欄位與伸出去的部分吃乾淨。
  const order = MEMBERS.map((m, k) => k).sort((a, b) => MEMBERS[b].front - MEMBERS[a].front);
  // 先各自在自己的欄位內擴張，再做越欄擴張；越欄只允許離自己的欄位不遠，
  // 否則整張圖是連通的，一擴就把所有人吞掉。
  const REACH = 45;
  const reachOf = k => [MEMBERS[k].column[0] - REACH, MEMBERS[k].column[1] + REACH];
  for (const k of order) {
    const [rx0, rx1] = reachOf(k);
    for (const cross of [false]) {
      let qh = 0;
      qt = 0;
      const [x0, y0, x1, y1] = MEMBERS[k].box;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * w + x;
        if (label[i] === k) q[qt++] = i;
      }
      while (qh < qt) {
        const i = q[qh++], x = i % w, y = (i - x) / w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
          if (j < 0 || j >= w * h) continue;
          if (bg[j] || label[j] >= 0) continue;
          const jx = j % w;
          if (cellOf[jx] !== k) continue;
          label[j] = k; q[qt++] = j;
        }
      }
    }
  }
  // 再做越欄擴張：由前到後，前面的人可以把手伸過欄位線，
  // 但只能伸到自己的欄位外 REACH 個像素內，不能沿著連通的圖一路吞下去。
  for (const k of order) {
    const [rx0, rx1] = reachOf(k);
    let qh = 0;
    qt = 0;
    for (let i = 0; i < w * h; i++) if (label[i] === k) q[qt++] = i;
    while (qh < qt) {
      const i = q[qh++], x = i % w, y = (i - x) / w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j < 0 || j >= w * h) continue;
        if (bg[j] || label[j] >= 0) continue;
        const jx = j % w;
        if (jx < rx0 || jx > rx1) continue;
        label[j] = k; q[qt++] = j;
      }
    }
  }
}

const boxes = MEMBERS.map(() => ({x0: w, x1: -1, y0: h, y1: -1, n: 0}));
for (let i = 0; i < w * h; i++) {
  const k = label[i];
  if (k < 0) continue;
  const x = i % w, y = (i - x) / w;
  const b = boxes[k];
  b.n++;
  if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x;
  if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
}

const entries = [];
MEMBERS.forEach((m, k) => {
  const b = boxes[k];
  if (!b.n) throw new Error(`${m.name} 沒有切到像素`);
  const pad = 4;
  const x0 = Math.max(0, b.x0 - pad), x1 = Math.min(w - 1, b.x1 + pad);
  const y0 = Math.max(0, b.y0 - pad), y1 = Math.min(h - 1, b.y1 + pad);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const cut = Buffer.alloc(cw * ch * 4);
  let topSum = 0, topN = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x, o = ((y - y0) * cw + (x - x0)) * 4;
    const src = i * 4;
    if (label[i] !== k) continue;   // 只留下自己的像素；被別人擋住的地方留白
    cut[o] = rgba[src]; cut[o + 1] = rgba[src + 1]; cut[o + 2] = rgba[src + 2]; cut[o + 3] = rgba[src + 3];
    if (y - b.y0 < (b.y1 - b.y0) * .12) { topSum += x - x0; topN++; }
  }
  const outH = Math.min(ch, MAX_H), outW = Math.max(1, Math.round(cw * outH / ch));
  const scaled = scale(cut, cw, ch, outW, outH);
  const PAD = 6, W = outW + PAD * 2, H = outH + PAD * 2;
  const canvas = Buffer.alloc(W * H * 4);
  for (let y = 0; y < outH; y++) scaled.copy(canvas, ((y + PAD) * W + PAD) * 4, y * outW * 4, (y + 1) * outW * 4);
  const file = `toshokan-${k}.png`;
  savePng(path.join(CAST, file), W, H, canvas);
  // 頭的位置用官方主視覺裡的臉部座標換算過來，舞者的關節才會對得上。
  const headX = Math.round((m.head[0] - x0) * outW / cw) + PAD;
  const headY = Math.round((m.head[1] - y0) * outH / ch) + PAD;
  console.log(`${m.name} → ${file} ${W}x${H} head(${headX},${headY}) src(${x0},${y0})`);
  entries.push({file, w: W, h: H, headX, headY, source: [x0, y0], sheet: 'toshokan/keyvisual.png', name: m.name, intact: true, cv: m.cv});
});

const manifestPath = path.join(CAST, 'cast.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
manifest.toshokan = entries;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + '\n');
console.log('cast.json 的 toshokan 群組已更新');
