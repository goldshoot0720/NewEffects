#!/usr/bin/env node
// TVアニメ「氷菓」官方角色設定圖下載。
//
// 官方角色總覽 https://kotenbu.com/chara/ ，每個角色頁（chara/<key>.html）
// 是一張 1000×700 的三面圖：左邊是姓名／聲優／介紹的色塊，右邊是正面、側面、
// 背面三張全身像。原檔是 JPG（沒有 alpha），要另外去背，
// 由 tools/cutout-hyouka.py 處理。
//
// 輸出： assets/ref/hyouka/<key>.png   官方三面設定圖（PNG）
//        assets/ref/hyouka/cast-meta.json  角色名、聲優、官方頁
//
// 用法：node tools/fetch-hyouka.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'assets/ref/hyouka');
const BASE = 'https://kotenbu.com/chara';

// [key, 官方頁檔名, 官方名（漢字・假名依官方寫法）, 聲優]
// 名字依官方角色頁寫法，姓名之間不空格。
const CHARS = [
  ['hotaro', 'hotaro', '折木奉太郎', '中村悠一'],
  ['eru',    'eru',    '千反田える', '佐藤聡美'],
  ['satoshi','satoshi','福部里志',   '阪口大助'],
  ['mayaka', 'mayaka', '伊原摩耶花', '茅野愛衣'],
];

fs.mkdirSync(OUT, {recursive: true});

async function grab(url) {
  const res = await fetch(url, {headers: {'user-agent': 'Mozilla/5.0'}});
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

const meta = [];
for (const [key, page, name, cv] of CHARS) {
  const dest = path.join(OUT, `${key}.png`);
  const buf = await grab(`${BASE}/images/character_${page}.jpg`);
  fs.writeFileSync(dest, buf);
  meta.push({key, name, cv, page: `${BASE}/${page}.html`, source: `chara/images/character_${page}.jpg`});
  console.log(`→ assets/ref/hyouka/${key}.png  ${name}（${cv}）`);
}

fs.writeFileSync(path.join(OUT, 'cast-meta.json'), JSON.stringify(meta, null, 1) + '\n');
console.log('→ assets/ref/hyouka/cast-meta.json');
