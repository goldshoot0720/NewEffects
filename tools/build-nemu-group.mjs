#!/usr/bin/env node
// 「上を向いて歩こう covered by 午前二時のねむ」的主視覺：1920×1080 的夜空與粉紅髮女孩。
//
// 素材：assets/ref/cast/nemu-0.png（tools/cutout-nemu.mjs 切出）、
//      assets/ref/nemu/moon.png、star-1.png、star-2.png（MV 裡的月牙與星星）。
// 構圖沿用 MV 的元素：右上的黃色月牙、兩顆星星，和往上看的中���女孩。
//
// 用法：node tools/build-nemu-group.mjs
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/nemu');
const CAST = path.join(ROOT, 'assets/ref/cast');
const OUT = path.join(ROOT, 'assets/ref/nemu-group.png');
const W = 1920, H = 1080;

function load(file){
  const [w,h] = execFileSync('ffprobe', ['-v','error','-show_entries','stream=width,height','-of','csv=p=0', file])
    .toString().trim().split(',').map(Number);
  const rgba = execFileSync('ffmpeg', ['-v','error','-i', file, '-f','rawvideo','-pix_fmt','rgba','-'], {maxBuffer:1<<30});
  return {w, h, rgba};
}
function savePng(file, w, h, rgba){
  fs.mkdirSync(path.dirname(file), {recursive:true});
  execFileSync('ffmpeg', ['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${w}x${h}`,'-i','-',
    '-compression_level','9', file], {input: rgba});
}
const hash = n => { const s = Math.sin(n*127.1 + 311.7)*43758.5453; return s - Math.floor(s); };
const lerp = (a,b,u) => a + (b-a)*u;

// 夜空：上方深藍，往下翻成 MV 那種安靜的藍紫，底部留一條暖色地平線
const SKY = [[0x08,0x0c,0x24], [0x14,0x1f,0x52], [0x2f,0x3d,0x7a]];
const HORIZON = [0x6b, 0x63, 0x8f];
const canvas = Buffer.alloc(W*H*4);
for(let y = 0; y < H; y++){
  const v = y / (H - 1);
  let r, g, b;
  if(v < .62){
    const u = v / .62;
    r = lerp(SKY[0][0], SKY[1][0], u); g = lerp(SKY[0][1], SKY[1][1], u); b = lerp(SKY[0][2], SKY[1][2], u);
  } else if(v < .86){
    const u = (v - .62) / .24;
    r = lerp(SKY[1][0], SKY[2][0], u); g = lerp(SKY[1][1], SKY[2][1], u); b = lerp(SKY[1][2], SKY[2][2], u);
  } else {
    const u = (v - .86) / .14;
    r = lerp(SKY[2][0], HORIZON[0], u); g = lerp(SKY[2][1], HORIZON[1], u); b = lerp(SKY[2][2], HORIZON[2], u);
  }
  for(let x = 0; x < W; x++){
    const o = (y*W + x)*4;
    // 極輕微的橫向漸層，讓中央比兩邊亮一點
    const dx = (x - W*.5) / (W*.5);
    const lift = Math.max(0, 1 - dx*dx) * 16 * (1 - v);
    canvas[o] = Math.min(255, Math.round(r + lift));
    canvas[o+1] = Math.min(255, Math.round(g + lift));
    canvas[o+2] = Math.min(255, Math.round(b + lift));
    canvas[o+3] = 255;
  }
}

// 星點：上層較密，越接近地平線越少
for(let i = 0; i < 320; i++){
  const x = Math.round(hash(i*1.7 + .3) * W);
  const y = Math.round(Math.pow(hash(i*3.1 + 1.9), 1.6) * H * .78);
  const s = hash(i*5.3 + 7.1) > .86 ? 2 : 1;
  const a = .28 + hash(i*7.7 + 2.2) * .6;
  for(let dy = 0; dy < s; dy++) for(let dx = 0; dx < s; dx++){
    const o = ((y+dy)*W + (x+dx))*4;
    canvas[o] = Math.min(255, Math.round(canvas[o] + (255 - canvas[o]) * a));
    canvas[o+1] = Math.min(255, Math.round(canvas[o+1] + (255 - canvas[o+1]) * a));
    canvas[o+2] = Math.min(255, Math.round(canvas[o+2] + (255 - canvas[o+2]) * a));
  }
}

/* 把一張有 alpha 的 PNG 依雙線性取樣疊上去 */
function blit(img, dx, dy, dw, dh){
  for(let y = 0; y < dh; y++){
    const sy = Math.min(img.h - 1, Math.floor((y + .5) / dh * img.h));
    for(let x = 0; x < dw; x++){
      const sx = Math.min(img.w - 1, Math.floor((x + .5) / dw * img.w));
      const s = (sy*img.w + sx)*4;
      const a = img.rgba[s+3] / 255;
      if(a <= 0) continue;
      const px = dx + x, py = dy + y;
      if(px < 0 || py < 0 || px >= W || py >= H) continue;
      const o = (py*W + px)*4;
      canvas[o]   = Math.round(img.rgba[s]   * a + canvas[o]   * (1 - a));
      canvas[o+1] = Math.round(img.rgba[s+1] * a + canvas[o+1] * (1 - a));
      canvas[o+2] = Math.round(img.rgba[s+2] * a + canvas[o+2] * (1 - a));
    }
  }
}

// 月牙與星星（MV 裡的原圖，帶黑邊）
const moon = load(path.join(REF, 'moon.png'));
const star1 = load(path.join(REF, 'star-1.png'));
const star2 = load(path.join(REF, 'star-2.png'));
blit(moon, 1392, 108, 168, 193);
blit(star1, 1244, 96, 62, 68);
blit(star2, 1556, 268, 58, 60);

// 女孩：往上看著月牙，腳踩在地平線上
const girl = load(path.join(CAST, 'nemu-0.png'));
const girlH = 880, girlW = Math.round(girlH * girl.w / girl.h);
const girlX = 690, girlY = 1006 - girlH;
blit(girl, girlX, girlY, girlW, girlH);

// 腳下的柔光，把人物與地面連起來（橢圓形、邊緣完全散掉，不留硬邊）
{
  const cx = girlX + girlW/2, cy = 1002, rx = 250, ry = 46;
  for(let y = Math.max(0, cy - ry*3); y < Math.min(H, cy + ry*3); y++){
    for(let x = Math.max(0, cx - rx*3); x < Math.min(W, cx + rx*3); x++){
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if(d >= 1) continue;
      const a = .26 * Math.pow(1 - d, 2.4);
      const o = (y*W + x)*4;
      canvas[o]   = Math.min(255, Math.round(canvas[o]   + (170 - canvas[o])   * a));
      canvas[o+1] = Math.min(255, Math.round(canvas[o+1] + (160 - canvas[o+1]) * a));
      canvas[o+2] = Math.min(255, Math.round(canvas[o+2] + (205 - canvas[o+2]) * a));
    }
  }
}

// MV 裡那條手繪地面線：跟著 MV 的樣子畫一條會抖的細線
for(let x = 470; x < 1420; x++){
  const t = (x - 470) / 950;
  const y = Math.round(1004 + Math.sin(t*7.3) * 2 + Math.sin(t*21.7) * 1.2);
  const a = .5 * (1 - Math.pow(Math.abs(t - .5) * 2, 3));
  for(let dy = 0; dy < 3; dy++){
    const o = ((y+dy)*W + x)*4;
    canvas[o]   = Math.min(255, Math.round(canvas[o]   + (236 - canvas[o])   * a));
    canvas[o+1] = Math.min(255, Math.round(canvas[o+1] + (232 - canvas[o+1]) * a));
    canvas[o+2] = Math.min(255, Math.round(canvas[o+2] + (238 - canvas[o+2]) * a));
  }
}

savePng(OUT, W, H, canvas);

// 頭部座標：切圖裡的頭在 (105,109)，換算到主視覺的位置
const headX = Math.round(girlX + 105 / girl.w * girlW);
const headY = Math.round(girlY + 109 / girl.h * girlH);
console.log(`nemu-group.png ${W}×${H}  faces:[[${headX},${headY}]]`);
