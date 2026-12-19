#!/usr/bin/env node
// TVアニメ「暗殺教室」官方角色立繪下載。
//
// 官方角色總覽 https://www.ansatsu-anime.com/2014-2016/character/
// 每個角色頁（/2014-2016/character/chara/chara_eNN.php）的立繪在
//   https://www.ansatsu-anime.com/2014-2016/character/chara/img/chara_eNN.png
// 原圖自帶 alpha（535×約1000），可直接裁切。
//
// 這首歌由「3年E組うた担（渚&茅野&業&磯貝&前原）」演唱，
// 所以取這五位：E-1 赤羽業、E-2 磯貝悠馬、E-7 茅野カエデ、
// E-11 潮田渚、E-22 前原陽斗。
//
// 輸入： 無（直接下載）
// 輸出： assets/ref/ansatsu/<key>.png   官方立繪（RGBA）
//        assets/ref/ansatsu/cast-meta.json  角色名、聲優、官方頁、原始檔名
//
// 用法：node tools/fetch-ansatsu.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'assets/ref/ansatsu');
const BASE = 'https://www.ansatsu-anime.com/2014-2016/character/chara';

// [key, 官方編號, 官方名（漢字・假名依官方寫法）, 聲優, 教室座號]
const CHARS = [
  ['nagisa', 11, '潮田渚', '渕上舞', 'E-11'],
  ['kaede', 7, '茅野カエデ', '洲崎綾', 'E-7'],
  ['karuma', 1, '赤羽業', '岡本信彦', 'E-1'],
  ['yuma', 2, '磯貝悠馬', '逢坂良太', 'E-2'],
  ['haruto', 22, '前原陽斗', '浅沼晋太郎', 'E-22'],
];

fs.mkdirSync(OUT, {recursive: true});

async function grab(url) {
  const res = await fetch(url, {headers: {'user-agent': 'Mozilla/5.0'}});
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

const meta = [];
for (const [key, id, name, cv, seat] of CHARS) {
  const file = `chara_e${id}.png`;
  const dest = path.join(OUT, `${key}.png`);
  const buf = await grab(`${BASE}/img/${file}`);
  // 官方伺服器找不到時會回 HTML；確認是 PNG 才存檔。
  if (buf.slice(1, 4).toString() !== 'PNG') {
    console.warn(`  ! ${file} 不是 PNG（${buf.length} bytes）`);
    continue;
  }
  fs.writeFileSync(dest, buf);
  meta.push({
    key, id, seat, name, cv,
    file: `${key}.png`,
    source: `${BASE}/img/${file}`,
    page: `${BASE}/chara_e${id}.php`,
  });
  console.log(`✓ ${name.padEnd(8)} ${cv.padEnd(8)} ${file}`);
}
fs.writeFileSync(path.join(OUT, 'cast-meta.json'), JSON.stringify(meta, null, 1));
console.log(`→ ${meta.length} 人，assets/ref/ansatsu/cast-meta.json`);
