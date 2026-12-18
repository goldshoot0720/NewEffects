#!/usr/bin/env node
// 「乙女ゲー世界はモブに厳しい世界です」官方角色頁（mobseka.com/character/）的
// VISUAL 卡切成透明立繪，並登錄進 cast.json。
//
// 素材：assets/ref/mobseka/visual-01.png ～ visual-15.png
//   官方角色頁的全身 VISUAL 卡（1722×2004）。前四張原本是 AVIF，已轉成 PNG。
//   角色：リオン・フォウ・バルトファルト／オリヴィア／アンジェリカ・ラファ・レッドグレイブ／
//        マリエ・フォウ・ラーファン／ルクシオン／ユリウス／ジルク／ブラッド／クリス／
//        グレッグ／カイル／ミレーヌ／ヘルトルーデ／ヘルトラウダ／バンデル。
//
// 步驟：
//   1. 從四邊往內填充背景：背景是平滑的漸層（每張卡的左上與右下各一個色系），
//      鄰居色差在門檻內才算背景，遇到角色線稿就停住。
//   2. 取最大的連通區塊（角色本體），去掉角落裝飾與 "VISUAL" 字樣。
//   3. 裁掉透明邊界、補上與 tools/recut-cast.cjs 相同的留白，輸出
//      assets/ref/cast/mobseka-0..14.png。
//   4. headX／headY 用 recut-cast.cjs 的算法，讓 pv.js 的臉部錨點與其他群一致。
//
// 用法：node tools/cutout-mobseka.mjs
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/mobseka');
const OUT = path.join(ROOT, 'assets/ref/cast');
const MANIFEST = path.join(OUT, 'cast.json');

// 群組名稱用 mobseka2（角色頁是第2期的完整卡司），跟另一個工作正在做的
// 「selfish」那組 mobseka（第1期官網的九人）分開，避免互相覆寫。
const GROUP = 'mobseka2';

// (來源檔, 切圖檔, 名字)
const CHARS = [
  ['visual-01.png', 'mobseka2-0.png', 'リオン・フォウ・バルトファルト'],
  ['visual-02.png', 'mobseka2-1.png', 'オリヴィア'],
  ['visual-03.png', 'mobseka2-2.png', 'アンジェリカ・ラファ・レッドグレイブ'],
  ['visual-04.png', 'mobseka2-3.png', 'マリエ・フォウ・ラーファン'],
  ['visual-05.png', 'mobseka2-4.png', 'ルクシオン'],
  ['visual-06.png', 'mobseka2-5.png', 'ユリウス・ラファ・ホルファート'],
  ['visual-07.png', 'mobseka2-6.png', 'ジルク・フィア・マーモリア'],
  ['visual-08.png', 'mobseka2-7.png', 'ブラッド・フォウ・フィールド'],
  ['visual-09.png', 'mobseka2-8.png', 'クリス・フィア・アークライト'],
  ['visual-10.png', 'mobseka2-9.png', 'グレッグ・フォウ・セバーグ'],
  ['visual-11.png', 'mobseka2-10.png', 'カイル'],
  ['visual-12.png', 'mobseka2-11.png', 'ミレーヌ'],
  ['visual-13.png', 'mobseka2-12.png', 'ヘルトルーデ'],
  ['visual-14.png', 'mobseka2-13.png', 'ヘルトラウダ'],
  ['visual-15.png', 'mobseka2-14.png', 'バンデル'],
];

const T = 16;        // 鄰居色差門檻：漸層很平滑，角色線稿的落差遠大於此

function load(file){
  const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).toString().trim().split(',').map(Number);
  const rgba = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], {maxBuffer: 1 << 30});
  return {w, h, rgba};
}
function savePng(file, w, h, rgba){
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-compression_level', '9', file], {input: rgba});
}
const dist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

function cut(src){
  const {w, h, rgba} = src;
  const rgb = new Uint8Array(w*h*3);
  for(let i = 0; i < w*h; i++){
    rgb[i*3] = rgba[i*4]; rgb[i*3 + 1] = rgba[i*4 + 1]; rgb[i*3 + 2] = rgba[i*4 + 2];
  }
  const px = i => [rgb[i*3], rgb[i*3 + 1], rgb[i*3 + 2]];
  // 1. 背景填充：從四邊往內走，鄰居色差小於門檻就算背景
  const bg = new Uint8Array(w*h);
  const q = new Int32Array(w*h);
  let qh = 0, qt = 0;
  const seed = i => { if(!bg[i]){ bg[i] = 1; q[qt++] = i; } };
  for(let x = 0; x < w; x++){ seed(x); seed((h - 1)*w + x); }
  for(let y = 0; y < h; y++){ seed(y*w); seed(y*w + w - 1); }
  while(qh < qt){
    const i = q[qh++], x = i % w, y = (i - x)/w, c = px(i);
    const tryNext = j => {
      if(bg[j]) return;
      if(dist(c, px(j)) > T) return;
      bg[j] = 1; q[qt++] = j;
    };
    if(x > 0) tryNext(i - 1);
    if(x < w - 1) tryNext(i + 1);
    if(y > 0) tryNext(i - w);
    if(y < h - 1) tryNext(i + w);
  }
  // 2. 取最大的連通區塊（角色本體）
  const label = new Int32Array(w*h).fill(-1);
  const queue = new Int32Array(w*h);
  let best = {n: 0, k: -1, x0: w, x1: 0, y0: h, y1: 0}, k = 0;
  for(let s = 0; s < w*h; s++){
    if(bg[s] || label[s] >= 0) continue;
    let qh2 = 0, qt2 = 0, n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
    queue[qt2++] = s; label[s] = k;
    while(qh2 < qt2){
      const i = queue[qh2++], x = i % w, y = (i - x)/w;
      n++; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y;
      for(const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
        if(j >= 0 && !bg[j] && label[j] < 0){ label[j] = k; queue[qt2++] = j; }
    }
    if(n > best.n) best = {n, k, x0, x1, y0, y1};
    k++;
  }
  if(best.n < 40000) throw new Error(`角色前景太小（${best.n} px）`);
  // 3. 裁切 + 留白
  const height = best.y1 - best.y0 + 1;
  const pad = Math.max(5, Math.ceil(height * 0.009));
  const x0 = Math.max(0, best.x0 - pad), x1 = Math.min(w - 1, best.x1 + pad);
  const y0 = Math.max(0, best.y0 - pad), y1 = Math.min(h - 1, best.y1 + pad);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, out = Buffer.alloc(cw*ch*4);
  let head = 0, count = 0;
  for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++){
    const i = y*w + x, o = ((y - y0)*cw + (x - x0))*4, l = label[i];
    let a = 0;
    if(l === best.k) a = 255;
    if(a){
      // 邊界像素：依與鄰近背景色的距離給半透明，去掉一像素的底色溢色
      const edge = (x > 0 && bg[i - 1]) || (x < w - 1 && bg[i + 1]) || (y > 0 && bg[i - w]) || (y < h - 1 && bg[i + w]);
      if(edge){
        let r = 0, g = 0, b = 0, n = 0;
        for(const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]){
          if(j < 0 || !bg[j]) continue;
          r += rgb[j*3]; g += rgb[j*3 + 1]; b += rgb[j*3 + 2]; n++;
        }
        if(n){
          const d = dist(px(i), [r/n, g/n, b/n]);
          a = Math.max(0, Math.min(255, Math.round((d - T*.5)/(T*1.6)*255)));
        }
      }
    }
    out[o] = rgb[i*3]; out[o + 1] = rgb[i*3 + 1]; out[o + 2] = rgb[i*3 + 2]; out[o + 3] = a;
    if(y - best.y0 < height * 0.16 && a > 128){ head += x - x0; count++; }
  }
  return {
    cw, ch, out, x0, y0,
    headX: Math.round(head / Math.max(1, count)),
    headY: Math.round(height * 0.105) + pad,
  };
}

const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};
manifest[GROUP] = CHARS.map(([src, file, name]) => {
  const r = cut(load(path.join(REF, src)));
  savePng(path.join(OUT, file), r.cw, r.ch, r.out);
  console.log(`${src}: ${r.cw}x${r.ch} head(${r.headX},${r.headY})`);
  return {file, w: r.cw, h: r.ch, headX: r.headX, headY: r.headY, source: [r.x0, r.y0], sheet: 'mobseka/' + src, intact: true, name};
});
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
console.log(`cast.json 已更新（${GROUP} ${manifest[GROUP].length} 位）`);
