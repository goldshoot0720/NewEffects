#!/usr/bin/env node
// 「上を向いて歩こう covered by 午前二時のねむ」的封面角色去背切圖。
//
// 素材來源：該 MV 的首秒定格（assets/ref/nemu/frame-01.jpg，1280×720），
// 那一格沒有任何歌詞文字，只有粉紅髮女孩、黃色月牙與兩顆星星。
// 圖上是黑線白底的插畫，所以用「從邊界往內洪水填充白色」當背景，
// 白毛衣的內部被黑線包住，不會被填掉。
//
// 地面那條黑線會穿過腳底：靠「直線上方有沒有墨色」判斷，鞋子留著、線條刪掉。
//
// 用法：node tools/cutout-nemu.mjs
// 輸出：assets/ref/cast/nemu-0.png（角色）、assets/ref/nemu/moon.png（月牙與星星）
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/nemu');
const CAST = path.join(ROOT, 'assets/ref/cast');

function probe(file){
  return execFileSync('ffprobe', ['-v','error','-show_entries','stream=width,height','-of','csv=p=0', file])
    .toString().trim().split(',').map(Number);
}
function load(file){
  const [w,h] = probe(file);
  const rgba = execFileSync('ffmpeg', ['-v','error','-i', file, '-f','rawvideo','-pix_fmt','rgba','-'], {maxBuffer:1<<30});
  return {w, h, rgba};
}
function savePng(file, w, h, rgba){
  fs.mkdirSync(path.dirname(file), {recursive:true});
  execFileSync('ffmpeg', ['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${w}x${h}`,'-i','-',
    '-compression_level','9', file], {input: rgba});
}

// 平均亮度（0–255）
const lum = (rgba, i) => (rgba[i] + rgba[i+1] + rgba[i+2]) / 3;

// 白色背景判定：夠亮而且接近灰階，避免把淡藍的月光當成背景
function isPaper(rgba, i){
  const r = rgba[i], g = rgba[i+1], b = rgba[i+2];
  return lum(rgba, i) > 222 && Math.max(r,g,b) - Math.min(r,g,b) < 26;
}
function isInk(rgba, i){
  return lum(rgba, i) < 165;
}

/* 從邊界往內洪水填充，把背景像素標成透明 */
function matte(rgba, w, h, x0, y0, cw, ch){
  const alpha = new Uint8Array(cw*ch).fill(255);
  const seen = new Uint8Array(cw*ch);
  const stack = [];
  const push = (x,y) => {
    if(x < 0 || y < 0 || x >= cw || y >= ch) return;
    const k = y*cw + x;
    if(seen[k]) return;
    seen[k] = 1;
    if(!isPaper(rgba, ((y0+y)*w + (x0+x))*4)) return;
    alpha[k] = 0;
    stack.push(k);
  };
  for(let x = 0; x < cw; x++){ push(x, 0); push(x, ch-1); }
  for(let y = 0; y < ch; y++){ push(0, y); push(cw-1, y); }
  while(stack.length){
    const k = stack.pop(), x = k % cw, y = (k - x) / cw;
    push(x+1, y); push(x-1, y); push(x, y+1); push(x, y-1);
  }
  return alpha;
}

/* 裁切並保留透明 */
function crop(rgba, w, h, x0, y0, cw, ch, alpha){
  const out = Buffer.alloc(cw*ch*4);
  for(let y = 0; y < ch; y++) for(let x = 0; x < cw; x++){
    const s = ((y0+y)*w + (x0+x))*4, d = (y*cw + x)*4;
    out[d] = rgba[s]; out[d+1] = rgba[s+1]; out[d+2] = rgba[s+2]; out[d+3] = alpha[y*cw + x];
  }
  return out;
}

/* 去掉多餘的透明邊，再留 8px 邊距 */
function trim(out, cw, ch, pad = 8){
  let minX = cw, minY = ch, maxX = -1, maxY = -1;
  for(let y = 0; y < ch; y++) for(let x = 0; x < cw; x++){
    if(out[(y*cw + x)*4 + 3] > 8){ if(x < minX) minX = x; if(x > maxX) maxX = x; if(y < minY) minY = y; if(y > maxY) maxY = y; }
  }
  if(maxX < 0) throw new Error('裁切後沒有內容');
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(cw - 1, maxX + pad); maxY = Math.min(ch - 1, maxY + pad);
  const nw = maxX - minX + 1, nh = maxY - minY + 1;
  const res = Buffer.alloc(nw*nh*4);
  for(let y = 0; y < nh; y++) for(let x = 0; x < nw; x++){
    const s = ((y+minY)*cw + (x+minX))*4, d = (y*nw + x)*4;
    res[d] = out[s]; res[d+1] = out[s+1]; res[d+2] = out[s+2]; res[d+3] = out[s+3];
  }
  return {rgba: res, w: nw, h: nh};
}

/* 找出內容框與頭部位置（供 cast.json 的 headX/headY 使用） */
function measure(rgba, w, h){
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){
    if(rgba[(y*w + x)*4 + 3] > 16){ if(x < minX) minX = x; if(x > maxX) maxX = x; if(y < minY) minY = y; if(y > maxY) maxY = y; }
  }
  // 頭髮／臉的上半段：取內容上方 30% 內最寬的一段作為頭部
  let headBottom = minY + Math.round((maxY - minY) * .30);
  let hx = 0, hw = 0, top = h;
  for(let y = minY; y <= headBottom; y++){
    let rowMin = w, rowMax = -1;
    for(let x = minX; x <= maxX; x++) if(rgba[(y*w + x)*4 + 3] > 16){ if(x < rowMin) rowMin = x; if(x > rowMax) rowMax = x; }
    if(rowMax >= 0 && rowMax - rowMin > hw){ hw = rowMax - rowMin; hx = Math.round((rowMin + rowMax)/2); top = y; }
  }
  return {minX, minY, maxX, maxY, headX: hx, headY: top + Math.round(hw*0.15)};
}

/* ---------- 角色 ---------- */
const frame = path.join(REF, 'frame-01.jpg');
const {w, h, rgba} = load(frame);

// 女孩（含頭髮與腳步）在 x 500–710、y 130–650
const GIRL = {x: 496, y: 128, w: 220, h: 528};
let girlAlpha = matte(rgba, w, h, GIRL.x, GIRL.y, GIRL.w, GIRL.h);

// 地面線：y 644–652 一帶。只留「正上方有墨色」的直線像素（那是鞋子），其餘刪掉。
const LINE_TOP = 644 - GIRL.y, LINE_BOTTOM = 652 - GIRL.y;
for(let y = LINE_TOP; y <= LINE_BOTTOM && y < GIRL.h; y++){
  for(let x = 0; x < GIRL.w; x++){
    const k = y*GIRL.w + x;
    if(!girlAlpha[k]) continue;
    let above = false;
    for(let dy = 3; dy <= 26; dy++){
      const yy = y - dy;
      if(yy < 0) break;
      if(girlAlpha[yy*GIRL.w + x] && isInk(rgba, ((GIRL.y+yy)*w + GIRL.x+x)*4)){ above = true; break; }
    }
    if(!above) girlAlpha[k] = 0;
  }
}
const girlRaw = crop(rgba, w, h, GIRL.x, GIRL.y, GIRL.w, GIRL.h, girlAlpha);
const girl = trim(girlRaw, GIRL.w, GIRL.h);
fs.mkdirSync(CAST, {recursive:true});
savePng(path.join(CAST, 'nemu-0.png'), girl.w, girl.h, girl.rgba);
const m = measure(girl.rgba, girl.w, girl.h);
console.log(`nemu-0.png ${girl.w}×${girl.h} head(${m.headX},${m.headY}) 內容 x${m.minX}–${m.maxX} y${m.minY}–${m.maxY}`);

/* ---------- 月牙與星星 ---------- */
// 月牙 x 845–898、y 70–130；星星在 (790,74) 與 (907,155) 附近
const MOON = {x: 838, y: 62, w: 68, h: 78};
const moonAlpha = matte(rgba, w, h, MOON.x, MOON.y, MOON.w, MOON.h);
const moonRaw = crop(rgba, w, h, MOON.x, MOON.y, MOON.w, MOON.h, moonAlpha);
const moon = trim(moonRaw, MOON.w, MOON.h);
savePng(path.join(REF, 'moon.png'), moon.w, moon.h, moon.rgba);
console.log(`moon.png ${moon.w}×${moon.h}`);

const STARS = [{x: 784, y: 68, w: 32, h: 34}, {x: 901, y: 149, w: 34, h: 34}];
const stars = STARS.map(s => {
  const a = matte(rgba, w, h, s.x, s.y, s.w, s.h);
  const raw = crop(rgba, w, h, s.x, s.y, s.w, s.h, a);
  return trim(raw, s.w, s.h, 4);
});
savePng(path.join(REF, 'star-1.png'), stars[0].w, stars[0].h, stars[0].rgba);
savePng(path.join(REF, 'star-2.png'), stars[1].w, stars[1].h, stars[1].rgba);
console.log(`star-1.png ${stars[0].w}×${stars[0].h}  star-2.png ${stars[1].w}×${stars[1].h}`);
