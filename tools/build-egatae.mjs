#!/usr/bin/env node
// 「絶対称賛！／褒められたい」（HoneyWorks feat.ハコニワリリィ／TVアニメ『笑顔のたえない職場です。』OP）
// 官方角色頁的 stand.png 是「正面／側面／背面」三視圖加羅馬字排版，
// 所以先標記連通區塊，取中央最大塊（正面那一位），再裁掉粉紅排版，
// 輸出 cast/egatae-0..10.png、更新 cast.json 的 egatae 群組，
// 並拼出 1920×1080 群像 assets/ref/egatae/group.png。
// 用法：node tools/build-egatae.mjs
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/egatae'), CAST = path.join(ROOT, 'assets/ref/cast');
const GROUP = 'egatae', MAX_H = 960, PAD = 8;

// 索引順序就是 PV 卡司順序：主唱（双見奈々）放第一位，舞台會排到正中央。
const MEMBERS = [
  {file: 'character01.png', name: '双見奈々', color: '#8f5bb0', cv: '夏吉ゆうこ'},
  {file: 'character02.png', name: '佐藤楓', color: '#4f8f6d', cv: '雨宮天'},
  {file: 'character03.png', name: '間瑞希', color: '#d4607f', cv: '伊藤美来'},
  {file: 'character04.png', name: '梨田ありさ', color: '#c98a3a', cv: '小林ゆう'},
  {file: 'character05.png', name: '角館塔子', color: '#3f7fa8', cv: '松井恵理子'},
  {file: 'character06.png', name: '浅倉栞', color: '#7a6ab5', cv: '佐伯伊織'},
  {file: 'character07.png', name: 'ねこのて', color: '#b5673f', cv: '花井美春'},
  {file: 'character08.png', name: '滝沢蓮', color: '#5a6478', cv: '能登麻美子'},
  {file: 'character09.png', name: '立浪和歌子', color: '#8a6a52', cv: '井上喜久子'},
  {file: 'character10.png', name: '間柚希', color: '#d9a13c', cv: '早見沙織'},
  {file: 'character11.png', name: '早池峰和', color: '#3f9a94', cv: '上坂すみれ'}
];

const probe = file => execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).toString().trim().split(',').map(Number);
function load(file){
  const [w, h] = probe(file);
  const rgba = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], {maxBuffer: 1 << 30});
  return {w, h, rgba};
}
const savePng = (file, w, h, rgba) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-compression_level', '9', file], {input: rgba});

// 連通區塊標記（4 鄰接）。官方圖是三視圖加排版，中央那塊最大的是正面。
function components(rgba, w, h){
  const label = new Int32Array(w*h).fill(-1);
  const q = new Int32Array(w*h);
  const out = [];
  let k = 0;
  for(let s = 0; s < w*h; s++){
    if(rgba[s*4 + 3] < 8 || label[s] >= 0) continue;
    let head = 0, tail = 0;
    q[tail++] = s; label[s] = k;
    let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, r = 0, g = 0, b = 0;
    while(head < tail){
      const i = q[head++], x = i % w, y = (i - x)/w;
      n++; r += rgba[i*4]; g += rgba[i*4+1]; b += rgba[i*4+2];
      if(x < x0) x0 = x; if(x > x1) x1 = x;
      if(y < y0) y0 = y; if(y > y1) y1 = y;
      const push = j => { if(j >= 0 && j < w*h && rgba[j*4+3] >= 8 && label[j] < 0){ label[j] = k; q[tail++] = j; } };
      if(x > 0) push(i - 1); if(x < w - 1) push(i + 1);
      if(y > 0) push(i - w); if(y < h - 1) push(i + w);
    }
    out.push({k, n, x0, y0, x1, y1, rgb: [r/n, g/n, b/n]});
    k++;
  }
  return {label, list: out};
}

// 只取中央最大塊（正面），其餘是側面、背面與粉紅排版。
function frontView(file){
  const {w, h, rgba} = load(file);
  const {label, list} = components(rgba, w, h);
  const middle = list.filter(c => {
    const cx = (c.x0 + c.x1)/2;
    return cx > w*.28 && cx < w*.72;
  }).sort((a, b) => b.n - a.n);
  if(!middle.length) throw new Error(`${file}: 找不到中央的角色`);
  const front = middle[0];
  // 檢查：除了正面、側面、背面三塊，其餘都該是官網的粉紅排版（239,87,151）。
  // 有別的東西就代表角色身上有會被切掉的碎片，要先處理。
  const pink = c => Math.abs(c.rgb[0] - 239) < 28 && Math.abs(c.rgb[1] - 87) < 28 && Math.abs(c.rgb[2] - 151) < 28;
  const views = new Set(list.slice().sort((a, b) => b.n - a.n).slice(0, 3).map(c => c.k));
  const stray = list.filter(c => !views.has(c.k) && c.n > 100 && !pink(c));
  if(stray.length) throw new Error(`${file}: 有不是排版的碎塊 ${stray.length} 個，第一個 box=(${stray[0].x0},${stray[0].y0})-(${stray[0].x1},${stray[0].y1})`);
  const mask = new Uint8Array(w*h);
  for(let i = 0; i < w*h; i++) if(label[i] === front.k) mask[i] = 1;
  return {w, h, rgba, mask, front};
}

// 雙線性縮圖（線稿用最近鄰會出鋸齒）。
function scale(rgba, w, h, tw, th){
  const out = Buffer.alloc(tw*th*4);
  for(let y = 0; y < th; y++){
    const sy = (y + .5)*h/th - .5;
    const y0 = Math.max(0, Math.floor(sy)), y1 = Math.min(h - 1, y0 + 1);
    const fy = Math.max(0, Math.min(1, sy - y0));
    for(let x = 0; x < tw; x++){
      const sx = (x + .5)*w/tw - .5;
      const x0 = Math.max(0, Math.floor(sx)), x1 = Math.min(w - 1, x0 + 1);
      const fx = Math.max(0, Math.min(1, sx - x0));
      const o = (y*tw + x)*4;
      for(let c = 0; c < 4; c++){
        const p00 = rgba[(y0*w + x0)*4 + c], p01 = rgba[(y0*w + x1)*4 + c];
        const p10 = rgba[(y1*w + x0)*4 + c], p11 = rgba[(y1*w + x1)*4 + c];
        out[o + c] = Math.round((p00*(1 - fx) + p01*fx)*(1 - fy) + (p10*(1 - fx) + p11*fx)*fy);
      }
    }
  }
  return out;
}

fs.mkdirSync(CAST, {recursive: true});
const entries = MEMBERS.map((m, i) => {
  const src = path.join(REF, m.file);
  const {w, h, rgba, mask, front} = frontView(src);
  const pad = 6;
  const x0 = Math.max(0, front.x0 - pad), x1 = Math.min(w - 1, front.x1 + pad);
  const y0 = Math.max(0, front.y0 - pad), y1 = Math.min(h - 1, front.y1 + pad);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  // 只拷貝正面那塊的像素，粉紅排版與斜線不會跟著進來。
  const cut = Buffer.alloc(cw*ch*4);
  let topSum = 0, topN = 0;
  for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++){
    const i = y*w + x, o = ((y - y0)*cw + (x - x0))*4;
    if(!mask[i]) continue;
    cut[o] = rgba[i*4]; cut[o+1] = rgba[i*4+1]; cut[o+2] = rgba[i*4+2]; cut[o+3] = rgba[i*4+3];
    if(y - front.y0 < (front.y1 - front.y0)*.12){ topSum += x - x0; topN++; }
  }
  const outH = Math.min(ch, MAX_H), outW = Math.max(1, Math.round(cw*outH/ch));
  const scaled = scale(cut, cw, ch, outW, outH);
  const W = outW + PAD*2, H = outH + PAD*2, canvas = Buffer.alloc(W*H*4);
  for(let y = 0; y < outH; y++) scaled.copy(canvas, ((y + PAD)*W + PAD)*4, y*outW*4, (y + 1)*outW*4);
  const file = `${GROUP}-${i}.png`;
  savePng(path.join(CAST, file), W, H, canvas);
  const headX = Math.round((topSum/Math.max(1, topN))*outW/cw) + PAD;
  const headY = Math.round(outH*.09) + PAD;
  console.log(`${m.file} → ${file} ${W}x${H} head(${headX},${headY}) ${m.name}`);
  return {file, w: W, h: H, headX, headY, source: [x0, y0], sheet: `egatae/${m.file}`, name: m.name, intact: true, cv: m.cv};
});

const manifestPath = path.join(CAST, 'cast.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
manifest[GROUP] = entries;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + '\n');

// 群像主視覺：漫畫編輯部的稿紙與印刷套印偏移（青綠＋粉紅），前排五人、後排六人。
const W = 1920, H = 1080;
const canvas = Buffer.alloc(W*H*4);
for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
  const v = y/H, o = (y*W + x)*4;
  // 稿紙：上方奶油白，下方淡粉
  canvas[o]     = Math.round(255*(1 - v) + 255*v);
  canvas[o + 1] = Math.round(250*(1 - v) + 226*v);
  canvas[o + 2] = Math.round(242*(1 - v) + 236*v);
  canvas[o + 3] = 255;
}
// 中央的大圓（對話框的感覺），再加一圈青綠套印偏移
const putDisc = (cx, cy, r, rgb, k) => {
  for(let y = Math.max(0, cy - r); y <= Math.min(H - 1, cy + r); y++)
    for(let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++){
      const d = Math.hypot(x - cx, y - cy)/r;
      if(d > 1) continue;
      const a = k*(1 - d*d);
      const o = (y*W + x)*4;
      canvas[o] = Math.round(canvas[o]*(1 - a) + rgb[0]*a);
      canvas[o+1] = Math.round(canvas[o+1]*(1 - a) + rgb[1]*a);
      canvas[o+2] = Math.round(canvas[o+2]*(1 - a) + rgb[2]*a);
    }
};
putDisc(984, 452, 470, [247, 121, 176], .30);
putDisc(950, 430, 470, [255, 255, 255], .55);
// 半調點網（越靠下越粗），像漫畫的網點紙
for(let y = 30; y < H; y += 11) for(let x = 22; x < W; x += 11){
  const r = 1.1 + y/H*3.4;
  for(let dy = -3; dy <= 3; dy++) for(let dx = -3; dx <= 3; dx++){
    if(dx*dx + dy*dy > r*r) continue;
    const px = x + dx, py = y + dy;
    if(px < 0 || px >= W || py < 0 || py >= H) continue;
    const o = (py*W + px)*4, a = .1 + y/H*.16;
    canvas[o] = Math.round(canvas[o]*(1 - a) + 239*a);
    canvas[o+1] = Math.round(canvas[o+1]*(1 - a) + 87*a);
    canvas[o+2] = Math.round(canvas[o+2]*(1 - a) + 151*a);
  }
}
// 桌面的分隔線
for(let y = 0; y < H; y++){
  const o = (y*W)*4;
  if(y > 905){
    const k = .06 + (y - 905)/(H - 905)*.10;
    canvas[o] = Math.round(canvas[o]*(1 - k));
    canvas[o+1] = Math.round(canvas[o+1]*(1 - k));
    canvas[o+2] = Math.round(canvas[o+2]*(1 - k));
  }
}

// index / 中心 x / 腳底 y / 身高；後排先畫
const LAYOUT = [
  {i: 8, x: 175, base: 782, h: 596},   // 立浪和歌子
  {i: 7, x: 490, base: 768, h: 580},   // 滝沢蓮
  {i: 4, x: 795, base: 774, h: 586},   // 角館塔子
  {i: 5, x: 1105, base: 768, h: 580},  // 浅倉栞
  {i: 9, x: 1410, base: 774, h: 586},  // 間柚希
  {i: 10, x: 1720, base: 780, h: 594}, // 早池峰和
  {i: 1, x: 225, base: 1062, h: 790},  // 佐藤楓
  {i: 2, x: 590, base: 1070, h: 812},  // 間瑞希
  {i: 0, x: 960, base: 1078, h: 830},  // 双見奈々
  {i: 3, x: 1330, base: 1070, h: 812}, // 梨田ありさ
  {i: 6, x: 1690, base: 1062, h: 790}  // ねこのて
];
const faces = new Array(entries.length);
for(const slot of LAYOUT){
  const meta = entries[slot.i];
  const {w: iw, h: ih, rgba} = load(path.join(CAST, meta.file));
  const k = slot.h/ih, dw = Math.round(iw*k), dh = Math.round(ih*k);
  const left = Math.round(slot.x - dw/2), top = Math.round(slot.base - dh);
  // 腳下淡淡的影子
  const cx = slot.x, cy = slot.base - 6, rx = dw*.30, ry = 12;
  for(let y = Math.round(cy - ry); y <= cy + ry; y++) for(let x = Math.round(cx - rx); x <= cx + rx; x++){
    if(x < 0 || x >= W || y < 0 || y >= H) continue;
    const u = ((x - cx)/rx)**2 + ((y - cy)/ry)**2;
    if(u > 1) continue;
    const o = (y*W + x)*4, k2 = .24*(1 - u);
    canvas[o] = Math.round(canvas[o]*(1 - k2)); canvas[o+1] = Math.round(canvas[o+1]*(1 - k2)); canvas[o+2] = Math.round(canvas[o+2]*(1 - k2));
  }
  for(let y = 0; y < dh; y++) for(let x = 0; x < dw; x++){
    const sx = Math.min(iw - 1, Math.floor(x/k)), sy = Math.min(ih - 1, Math.floor(y/k));
    const so = (sy*iw + sx)*4, a = rgba[so + 3]/255;
    if(!a) continue;
    const tx = left + x, ty = top + y;
    if(tx < 0 || tx >= W || ty < 0 || ty >= H) continue;
    const to = (ty*W + tx)*4;
    for(let c = 0; c < 3; c++) canvas[to + c] = Math.round(rgba[so + c]*a + canvas[to + c]*(1 - a));
    canvas[to + 3] = 255;
  }
  faces[slot.i] = [Math.round(left + meta.headX*k), Math.round(top + meta.headY*k + dh*.05)];
}
const groupOut = path.join(REF, 'group.png');
savePng(groupOut, W, H, canvas);
console.log(`egatae：十一張切圖與 cast.json 已更新，群像 → ${path.relative(ROOT, groupOut)}`);
console.log('faces: [' + faces.map(f => `[${f[0]}, ${f[1]}]`).join(', ') + ']');
