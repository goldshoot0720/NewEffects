#!/usr/bin/env node
// TVアニメ「Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。」（エパリダ）
// 官方角色立繪下載。
//
// 官方角色總覽 https://www.arank-party-ridatsu-official.com/character/
// 每個角色頁（例如 /character/yuke/）的全身立繪位於
//   /assets/img/chara/<slug>/main_1_pc.png   （桌機版）
//   /assets/img/chara/<slug>/main_1.png      （手機版）
// 原圖自帶 alpha，可直接去邊裁切。
//
// 輸入： 無（直接下載）
// 輸出： assets/ref/aparida/<slug>-full.png   官方立繪（RGBA）
//        assets/ref/aparida/cast-meta.json    角色名、CV、檔名
//
// 用法：node tools/fetch-aparida.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'assets/ref/aparida');
const SITE = 'https://www.arank-party-ridatsu-official.com';

// [slug, 官方名]
const CHARS = [
  ['yuke', 'ユーク'],
  ['marina', 'マリナ'],
  ['silk', 'シルク'],
  ['rain', 'レイン'],
  ['nene', 'ネネ'],
  ['jamie', 'ジェミー'],
  ['simon', 'サイモン'],
  ['barry', 'バリー'],
  ['camilla', 'カミラ'],
  ['benwood', 'ベンウッド'],
  ['mamar', 'ママル'],
  ['saga', 'サーガ'],
  ['camerat-kun', 'キャメラット君'],
  ['niberune', 'ニーベルン'],
  ['loge', 'ロゥゲ'],
  ['maniella', 'マニエラ'],
  ['mastoma', 'マストマ'],
  ['vincent-V', 'ビンセント五世'],
  ['selfy-chan', 'セルフィーちゃん'],
  ['persephone', 'レディ・ペルセポネ'],
];

fs.mkdirSync(OUT, {recursive: true});

async function grab(url, binary) {
  const res = await fetch(url, {headers: {'user-agent': 'Mozilla/5.0'}});
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return binary ? Buffer.from(await res.arrayBuffer()) : res.text();
}

const meta = [];
for (const [slug, name] of CHARS) {
  let html = '';
  try {
    html = await grab(`${SITE}/character/${slug}/`);
  } catch (e) {
    console.warn(`  ! ${slug} 角色頁取不到：${e.message}`);
  }
  const cvMatch = html.match(/chara-detail__cv">([^<]+)</);
  const cv = cvMatch ? cvMatch[1].trim() : '';

  const dest = path.join(OUT, `${slug}-full.png`);
  let buf = null;
  for (const file of ['main_1_pc.png', 'main_1.png']) {
    try {
      const b = await grab(`${SITE}/assets/img/chara/${slug}/${file}`, true);
      if (b.slice(1, 4).toString() !== 'PNG') {
        console.warn(`  ! ${slug}/${file} 不是 PNG（${b.length} bytes）`);
        continue;
      }
      buf = b;
      break;
    } catch (e) {
      console.warn(`  ! ${slug}/${file}：${e.message}`);
    }
  }
  if (!buf) {
    console.warn(`  ! ${slug} 立繪取不到`);
    continue;
  }
  fs.writeFileSync(dest, buf);
  meta.push({slug, name, cv, file: `${slug}-full.png`});
  console.log(`✓ ${name.padEnd(12)} ${cv.padEnd(10)} ${slug}-full.png (${buf.length} bytes)`);
}
fs.writeFileSync(path.join(OUT, 'cast-meta.json'), JSON.stringify(meta, null, 1));
console.log(`→ ${meta.length} 人，cast-meta.json`);
