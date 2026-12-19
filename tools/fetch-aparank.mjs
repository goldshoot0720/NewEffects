#!/usr/bin/env node
// TVアニメ『Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。』（エパリダ）官方角色立繪下載。
//
// 官方角色總覽 https://www.arank-party-ridatsu-official.com/character/
// 每個角色頁（例如 /character/yuke/）的「立ち絵」在
//   /assets/img/chara/<slug>/main_1.png      （750×1156，預設顯示的第一張全身立繪）
//   /assets/img/chara/<slug>/main_1_pc.png   （桌面版畫布）
// 原圖自帶 alpha，可直接去邊裁切。
//
// 角色頁左上角那張菱形小圖是 /assets/img/chara/<slug>/icon.png（只有半身），
// 不是立繪，一律忽略；這裡只抓 main_1 系列。
//
// 輸入： 無（直接下載）
// 輸出： assets/ref/aparank/<slug>-full.png   官方立繪（RGBA）
//        assets/ref/aparank/cast-meta.json     角色名、CV、檔名
//
// 用法：node tools/fetch-aparank.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'assets/ref/aparank');
const SITE = 'https://www.arank-party-ridatsu-official.com';

// [slug, 角色頁 slug, 官方名（漢字・假名依官方寫法）]
// 順序依官方 CHARACTER 總覽頁由左至右。
const CHARS = [
  ['yuke',        'yuke',        'ユーク'],
  ['marina',      'marina',      'マリナ'],
  ['silk',        'silk',        'シルク'],
  ['rain',        'rain',        'レイン'],
  ['nene',        'nene',        'ネネ'],
  ['jamie',       'jamie',       'ジェミー'],
  ['niberune',    'niberune',    'ニーベルン'],
  ['simon',       'simon',       'サイモン'],
  ['barry',       'barry',       'バリー'],
  ['camilla',     'camilla',     'カミラ'],
  ['benwood',     'benwood',     'ベンウッド'],
  ['mamar',       'mamar',       'ママル'],
  ['saga',        'saga',        'サーガ'],
  ['loge',        'loge',        'ロゥゲ'],
  ['maniella',    'maniella',    'マニエラ'],
  ['mastoma',     'mastoma',     'マストマ'],
  ['vincent-v',   'vincent-v',   'ビンセント五世'],
  ['camerat-kun', 'camerat-kun', 'キャメラット君'],
  ['selfy-chan',  'selfy-chan',  'セルフィーちゃん'],
  ['persephone',  'persephone',  'レディ・ペルセポネ'],
];

fs.mkdirSync(OUT, {recursive: true});

async function grab(url, binary) {
  const res = await fetch(url, {headers: {'user-agent': 'Mozilla/5.0'}});
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return binary ? Buffer.from(await res.arrayBuffer()) : res.text();
}

const meta = [];
for (const [slug, page, name] of CHARS) {
  let html = '';
  try {
    html = await grab(`${SITE}/character/${page}/`);
  } catch (e) {
    console.warn(`  ! ${page} 角色頁取不到：${e.message}`);
  }
  // 官方名稱與聲優都直接寫在角色頁上，不另外建表。
  const nameMatch = html.match(/chara-detail__name">([^<]*)<\/h2>/);
  const cvMatch = html.match(/chara-detail__cv">([^<]*)<\/p>/);
  const officialName = nameMatch ? nameMatch[1].trim() : '';
  const cv = cvMatch ? cvMatch[1].trim().replace(/\s+/g, ' ') : '';
  if (officialName && officialName !== name) {
    console.warn(`  ! ${slug} 官方名不一致：頁面「${officialName}」vs 清單「${name}」`);
  }

  const buf = await grab(`${SITE}/assets/img/chara/${slug}/main_1.png`, true);
  // 官方伺服器找不到時會回 HTML；確認是 PNG 才存檔。
  if (buf.slice(1, 4).toString() !== 'PNG') {
    console.warn(`  ! ${slug}/main_1.png 不是 PNG（${buf.length} bytes）`);
    continue;
  }
  fs.writeFileSync(path.join(OUT, `${slug}-full.png`), buf);
  meta.push({slug, page, name: officialName || name, cv, file: `${slug}-full.png`});
  console.log(`✓ ${(officialName || name).padEnd(12)} ${cv.padEnd(14)} ${slug}/main_1.png`);
}
fs.writeFileSync(path.join(OUT, 'cast-meta.json'), JSON.stringify(meta, null, 1));
console.log(`→ ${meta.length} 人，cast-meta.json`);
