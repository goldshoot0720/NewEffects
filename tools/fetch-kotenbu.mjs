#!/usr/bin/env node
// TVアニメ「氷菓」官方角色立繪下載。
//
// 角色總覽 https://www.kyotoanimation.co.jp/kotenbu/character/
// 每個角色資料夾（/kotenbu/img/character/<dir>/）放的是同一個人物的三視圖：
//   01.png 正面　02.png 側面　03.png 背面
// 原圖是 240×480 的透明 PNG，腳底在圖的下緣，可以直接裁切去背。
// 角色頁 https://kotenbu.com/chara/<page>.html 是官方設定頁（含姓名與聲優）。
//
// [key, 官方資料夾, 官方設定頁, 官方名（漢字・假名依官方寫法）, 聲優]
// 名字依官方寫法，姓名之間不空格。
const CHARS = [
  ['hotaro',  'oreki',     'hotaro',  '折木奉太郎', '中村悠一'],
  ['eru',     'chitanda',  'eru',     '千反田える', '佐藤聡美'],
  ['satoshi', 'fukube',    'satoshi', '福部里志',   '阪口大助'],
  ['mayaka',  'ibara',     'mayaka',  '伊原摩耶花', '茅野愛衣'],
];

// 輸出： assets/ref/kotenbu/<key>-NN.png   官方三視圖（01 正面／02 側面／03 背面）
//        assets/ref/kotenbu/cast-meta.json  角色名、聲優、官方頁
//
// 用法：node tools/fetch-kotenbu.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'assets/ref/kotenbu');
const BASE = 'https://www.kyotoanimation.co.jp/kotenbu/img/character';
const PAGES = 'https://kotenbu.com/chara';

fs.mkdirSync(OUT, {recursive: true});

async function grab(url) {
  const res = await fetch(url, {headers: {'user-agent': 'Mozilla/5.0'}});
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

const meta = [];
for (const [key, dir, page, name, cv] of CHARS) {
  for (const no of ['01', '02', '03']) {
    const buf = await grab(`${BASE}/${dir}/${no}.png`);
    fs.writeFileSync(path.join(OUT, `${key}-${no}.png`), buf);
  }
  meta.push({
    key, name, cv,
    page: `${PAGES}/${page}.html`,
    source: `/kotenbu/img/character/${dir}/01.png`,
  });
  console.log(`→ assets/ref/kotenbu/${key}-01..03.png  ${name}（${cv}）`);
}

fs.writeFileSync(path.join(OUT, 'cast-meta.json'), JSON.stringify(meta, null, 1) + '\n');
console.log('→ assets/ref/kotenbu/cast-meta.json');
