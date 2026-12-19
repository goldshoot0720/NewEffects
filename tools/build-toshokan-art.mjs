#!/usr/bin/env node
// 「図書館戦争」的角色素材：官方主視覺清理 + 六人合照切圖。
//
// 兩份官方素材：
//   1. assets/ref/toshokan/keyvisual.jpg —— 2008 年官方網站的主視覺（800×769），
//      下方疊了一塊純灰的「更新情報」面板。面板是實色 (127,127,127)，角色畫在
//      面板之上，所以把面板底色與文字換回白就能還原乾淨的原畫。
//   2. assets/ref/toshokan/lineup.png —— 六人站排的官方合照（373×316），
//      角色彼此不重疊，適合切出全身立繪；先放大四倍再切，邊緣才不會太粗。
//
// 輸出：
//   assets/ref/toshokan/keyvisual.png   清理後的主視覺
//   assets/ref/cast/toshokan-N.png       六張透明立繪
//   assets/ref/cast/cast.json            toshokan 群組（名字與官方日文一致）
//
// 用法：node tools/build-toshokan-art.mjs
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/toshokan');
const CAST = path.join(ROOT, 'assets/ref/cast');
const KEYVISUAL = path.join(REF, 'keyvisual.jpg');
const LINEUP = path.join(REF, 'lineup.png');
const MAX_H = 1100;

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

// ---- 1. 去掉「更新情報」面板，���原官方主視覺 --------------------------------
{
  const {w, h, rgba} = load(KEYVISUAL);
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4;
    if (rgba[o] === 127 && rgba[o + 1] === 127 && rgba[o + 2] === 127) {
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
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
  console.log(`→ assets/ref/toshokan/keyvisual.png（${w}x${h}，面板 x=${x0}..${x1} y=${y0}..${y1} 已還原）`);
}

// ---- 2. 六人合照切圖 --------------------------------------------------------
// 座標是合照原圖（373×316）的像素；放大四倍後再切，邊緣才不會太粗。
// 名字與官方日文一致：笠原郁、柴崎麻子、玄田竜助、小牧幹久、堂上篤、手塚光。
const MEMBERS = [
  {name: '笠原郁', cv: '井上麻里奈', box: [156, 39, 188, 84], column: [155, 207], front: 4},
  {name: '柴崎麻子', cv: '沢城みゆき', box: [102, 52, 140, 94], column: [100, 155], front: 5},
  {name: '玄田竜助', cv: '鈴森勘司', box: [26, 2, 66, 46], column: [0, 100], front: 6},
  {name: '小牧幹久', cv: '石田彰', box: [265, 32, 298, 78], column: [260, 312], front: 2},
  {name: '堂上篤', cv: '前野智昭', box: [211, 44, 244, 86], column: [207, 260], front: 3},
  {name: '手塚光', cv: '鈴木達央', box: [323, 20, 355, 62], column: [312, 372], front: 1},
];

const UP = 4;
const src = load(LINEUP);
const big = {
  w: src.w * UP,
  h: src.h * UP,
  rgba: scale(src.rgba, src.w, src.h, src.w * UP, src.h * UP),
};
const w = big.w, h = big.h, rgba = big.rgba;

// 白底：合照的背景是帶一點漸層的米白（235～255），衣服的白襯衫也在同一個亮度，
// 但襯衫被深色線稿包住，所以用「夠亮又夠中性」當候選，再從畫面邊界往內填，
// 只有連得到邊界的才算背景。
const bg = new Uint8Array(w * h);
{
  const q = new Int32Array(w * h);
  let qh = 0, qt = 0;
  const isBg = i => {
    const o = i * 4;
    const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    return mn > 218 && mx - mn < 16;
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

const S = v => Math.round(v * UP);
const label = new Int32Array(w * h).fill(-1);
const cellOf = new Int32Array(w).fill(-1);
const byFront = MEMBERS.map((m, k) => k).sort((a, b) => MEMBERS[b].front - MEMBERS[a].front);
for (const k of byFront) {
  for (let x = S(MEMBERS[k].column[0]); x <= S(MEMBERS[k].column[1]); x++) {
    if (cellOf[x] < 0) cellOf[x] = k;
  }
}
// 先把每個人的頭部框標給自己，後面的擴張不會把別人的臉算走。
{
  MEMBERS.forEach((m, k) => {
    const [x0, y0, x1, y1] = m.box.map(S);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      if (i < 0 || i >= w * h || bg[i] || label[i] >= 0) continue;
      label[i] = k;
    }
  });
}
// 各自在自己的欄位內擴張。
for (const k of byFront) {
  const [x0, y0, x1, y1] = MEMBERS[k].box.map(S);
  const q = new Int32Array(w * h);
  let qh = 0, qt = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x;
    if (label[i] === k) q[qt++] = i;
  }
  while (qh < qt) {
    const i = q[qh++], x = i % w, y = (i - x) / w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
      if (j < 0 || j >= w * h) continue;
      if (bg[j] || label[j] >= 0) continue;
      if (cellOf[j % w] !== k) continue;
      label[j] = k; q[qt++] = j;
    }
  }
}
// 越欄擴張：伸出去的手可以跨過欄位線，但不能沿著連通的圖一路吞下去。
const REACH = 30;
for (const k of byFront) {
  const rx0 = S(MEMBERS[k].column[0]) - REACH, rx1 = S(MEMBERS[k].column[1]) + REACH;
  const q = new Int32Array(w * h);
  let qh = 0, qt = 0;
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

const entries = [];
MEMBERS.forEach((m, k) => {
  let x0 = w, x1 = -1, y0 = h, y1 = -1, n = 0;
  for (let i = 0; i < w * h; i++) {
    if (label[i] !== k) continue;
    const x = i % w, y = (i - x) / w;
    n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (!n) throw new Error(`${m.name} 沒有切到像素`);
  const pad = 4;
  x0 = Math.max(0, x0 - pad); x1 = Math.min(w - 1, x1 + pad);
  y0 = Math.max(0, y0 - pad); y1 = Math.min(h - 1, y1 + pad);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const cut = Buffer.alloc(cw * ch * 4);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x;
    if (label[i] !== k) continue;
    const o = ((y - y0) * cw + (x - x0)) * 4, s = i * 4;
    cut[o] = rgba[s]; cut[o + 1] = rgba[s + 1]; cut[o + 2] = rgba[s + 2]; cut[o + 3] = rgba[s + 3];
  }
  const outH = Math.min(ch, MAX_H), outW = Math.max(1, Math.round(cw * outH / ch));
  const scaled = scale(cut, cw, ch, outW, outH);
  const PAD = 6, W = outW + PAD * 2, H = outH + PAD * 2;
  const canvas = Buffer.alloc(W * H * 4);
  for (let y = 0; y < outH; y++) scaled.copy(canvas, ((y + PAD) * W + PAD) * 4, y * outW * 4, (y + 1) * outW * 4);
  const file = `toshokan-${k}.png`;
  savePng(path.join(CAST, file), W, H, canvas);
  // 頭的位置用合照原圖的臉部座標換算過來，舞者的關節才會對得上。
  const headX = Math.round(((S(m.box[0]) + S(m.box[2])) / 2 - x0) * outW / cw) + PAD;
  const headY = Math.round((S(m.box[1]) - y0) * outH / ch) + PAD;
  console.log(`${m.name} → ${file} ${W}x${H} head(${headX},${headY}) 來源(${x0},${y0})`);
  entries.push({
    file, w: W, h: H, headX, headY,
    source: [Math.round(x0 / UP), Math.round(y0 / UP)],
    sheet: 'toshokan/lineup.png',
    name: m.name, intact: true, cv: m.cv,
  });
});

const manifestPath = path.join(CAST, 'cast.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
manifest.toshokan = entries;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + '\n');
console.log('cast.json 的 toshokan 群組已更新');
