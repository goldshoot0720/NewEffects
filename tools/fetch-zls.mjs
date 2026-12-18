#!/usr/bin/env node
// TVアニメ「ゾンビランドサガ リベンジ」官方角色立繪下載。
//
// 官方角色總覽 https://zombielandsaga.com/character/
// 每個角色頁（/character/N.php）的立繪在
//   https://zombielandsaga.com/assets/img/characterN_main.png    通常Ver.
//   https://zombielandsaga.com/assets/img/characterN_idol.png    アイドルVer.
//   https://zombielandsaga.com/assets/img/characterN_zombie.png  ゾンビVer.
// 原圖自帶 alpha（405×790），可直接裁切。
//
// 關鍵字對應官方角色頁編號；歌曲是 idols 演唱的 ED，所以優先取 アイドルVer.，
// 巽幸太郎官方只有一種版本（_main）。
//
// 輸入： 無（直接下載）
// 輸出： assets/ref/zls/<key>.png   官方立繪（RGBA）
//        assets/ref/zls/cast-meta.json  角色名、聲優、官方頁、原始檔名
//
// 用法：node tools/fetch-zls.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'assets/ref/zls');
const BASE = 'https://zombielandsaga.com/assets/img';

// [key, 官方編號, 版本, 官方名（漢字・假名依官方寫法）, 聲優]
// 名字依官方角色頁寫法，姓名之間不空格。
const CHARS = [
  ['sakura',   2, 'idol',   '源さくら',     '本渡楓'],
  ['tatsumi',  1, 'main',   '巽幸太郎',     '宮野真守'],
  ['saki',     3, 'idol',   '二階堂サキ',   '田野アサミ'],
  ['ai',       4, 'idol',   '水野愛',       '種田梨沙'],
  ['junko',    5, 'idol',   '紺野純子',     '河瀬茉希'],
  ['yuugiri',  6, 'idol',   'ゆうぎり',     '衣川里佳'],
  ['lily',     7, 'idol',   '星川リリィ',   '田中美海'],
];

fs.mkdirSync(OUT, {recursive: true});

async function grab(url) {
  const res = await fetch(url, {headers: {'user-agent': 'Mozilla/5.0'}});
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

const meta = [];
for (const [key, id, ver, name, cv] of CHARS) {
  const file = `character${id}_${ver}.png`;
  const dest = path.join(OUT, `${key}.png`);
  const buf = await grab(`${BASE}/${file}`);
  // 官方伺服器找不到時會回 HTML；確認是 PNG 才存檔。
  if (buf.slice(1, 4).toString() !== 'PNG') {
    console.warn(`  ! ${file} 不是 PNG（${buf.length} bytes）`);
    continue;
  }
  fs.writeFileSync(dest, buf);
  meta.push({
    key, id, ver, name, cv,
    file: `${key}.png`,
    source: `${BASE}/${file}`,
    page: `https://zombielandsaga.com/character/${id}.php`,
  });
  console.log(`✓ ${name.padEnd(8)} ${cv.padEnd(7)} ${file}`);
}
fs.writeFileSync(path.join(OUT, 'cast-meta.json'), JSON.stringify(meta, null, 1));
console.log(`→ ${meta.length} 人，assets/ref/zls/cast-meta.json`);
