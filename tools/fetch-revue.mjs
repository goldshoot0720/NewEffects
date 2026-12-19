#!/usr/bin/env node
// 少女☆歌劇 レヴュースタァライト -Re LIVE-（スタリラ）官方角色立繪下載。
//
// 官方角色總覽 https://revuestarlight.bushimo.jp/character/
// 每個角色頁（例如 /character/karen/）的「レヴュー衣装」立繪位於
//   /wp-content/themes/revuestarlight/assets/images/pc/character/img-<學區>-<slug>-full.png
// 原圖自帶 alpha，可直接去邊裁切。
//
// 輸入： 無（直接下載）
// 輸出： .zwork/hoshi/ref/<slug>-full.png   官方立繪（RGBA）
//        .zwork/hoshi/ref/cast-meta.json    角色名、學區、CV、檔名
//
// 用法：node tools/fetch-revue.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, '.zwork/hoshi/ref');
const BASE = 'https://revuestarlight.bushimo.jp/wp-content/themes/revuestarlight/assets/images/pc/character';
const SITE = 'https://revuestarlight.bushimo.jp';

// [slug, 角色頁, 官方名（漢字・假名依官方寫法）]
const CHARS = [
  ['karen',    'karen',    '愛城華恋'],
  ['hikari',   'hikari',   '神楽ひかり'],
  ['mahiru',   'mahiru',   '露崎まひる'],
  ['claudine', 'claudine', '西條クロディーヌ'],
  ['maya',     'maya',     '天堂真矢'],
  ['junna',    'junna',    '星見純那'],
  ['nana',     'nana',     '大場なな'],
  ['futaba',   'futaba',   '石動双葉'],
  ['kaoruko',  'kaoruko',  '花柳香子'],
  ['tamao',    'tamao',    '巴珠緒'],
  ['ichie',    'ichie',    '音無いちえ'],
  ['fumi',     'fumi',     '夢大路文'],
  ['rui',      'rui',      '秋風塁'],
  ['yuyuko',   'yuyuko',   '田中ゆゆ子'],
  ['aruru',    'aruru',    '大月あるる'],
  ['misora',   'misora',   '叶美空'],
  ['lalafin',  'lalafin',  '野々宮ララフィン'],
  ['tsukasa',  'tsukasa',  '恵比寿つかさ'],
  ['shizuha',  'shizuha',  '胡蝶静羽'],
  ['akira',    'akira',    '雪代晶'],
  ['michiru',  'michiru',  '鳳ミチル'],
  ['meifan',   'meifan',   'リュウ・メイファン'],
  ['shiori',   'shiori',   '夢大路栞'],
  ['yachiyo',  'yachiyo',  '鶴姫やちよ'],
  ['stella',   'stella',   '高千穂ステラ'],
  ['shiro',    'shiro',    '大賀美詩呂'],
  ['ryoko',    'ryoko',    '小鳩良子'],
  ['minku',    'minku',    '海辺みんく'],
  ['kuina',    'kuina',    '森保クイナ'],
  ['koharu',   'koharu',   '柳小春'],
  ['suzu',     'suzu',     '南風涼'],
  ['hisame',   'hisame',   '穂波氷雨'],
  ['eru',      'elle',     'える'],
];

// 學區前綴：角色頁的立繪檔名用學區區分（special 用角色自身的 slug）。
const SCHOOL = {
  karen: 'seisho', hikari: 'seisho', mahiru: 'seisho', claudine: 'seisho', maya: 'seisho',
  junna: 'seisho', nana: 'seisho', futaba: 'seisho', kaoruko: 'seisho',
  tamao: 'rinmeikan', ichie: 'rinmeikan', fumi: 'rinmeikan', rui: 'rinmeikan', yuyuko: 'rinmeikan',
  aruru: 'frontier', misora: 'frontier', lalafin: 'frontier', tsukasa: 'frontier', shizuha: 'frontier',
  akira: 'seekfelt', michiru: 'seekfelt', meifan: 'seekfelt', shiori: 'seekfelt', yachiyo: 'seekfelt',
  // シークフェルト中等部（高千穂ステラら）は公式アセット名が special-* になっている。
  stella: 'special', shiro: 'special', ryoko: 'special', minku: 'special', kuina: 'special',
  koharu: 'seiran', suzu: 'seiran', hisame: 'seiran',
  eru: 'special',
};

fs.mkdirSync(OUT, {recursive: true});

async function grab(url, binary) {
  const res = await fetch(url, {headers: {'user-agent': 'Mozilla/5.0'}});
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return binary ? Buffer.from(await res.arrayBuffer()) : res.text();
}

const meta = [];
for (const [slug, page, name] of CHARS) {
  const school = SCHOOL[slug];
  const file = `img-${school}-${slug}-full.png`;
  const dest = path.join(OUT, `${slug}-full.png`);
  let html = '';
  try {
    html = await grab(`${SITE}/character/${page}/`);
  } catch (e) {
    console.warn(`  ! ${page} 角色頁取不到：${e.message}`);
  }
  const cvMatch = html.match(/CV\.\s*([^<\n]+)/);
  const cv = cvMatch ? cvMatch[1].trim().replace(/\s+/g, ' ') : '';
  const buf = await grab(`${BASE}/${file}`, true);
  // 官方伺服器找不到時會回 HTML；確認是 PNG 才存檔。
  if (buf.slice(1, 4).toString() !== 'PNG') {
    console.warn(`  ! ${file} 不是 PNG（${buf.length} bytes）`);
    continue;
  }
  fs.writeFileSync(dest, buf);
  meta.push({slug, page, name, cv, file: `${slug}-full.png`, school});
  console.log(`✓ ${name.padEnd(10)} ${cv.padEnd(12)} ${file}`);
}
fs.writeFileSync(path.join(OUT, 'cast-meta.json'), JSON.stringify(meta, null, 1));
console.log(`→ ${meta.length} 人，cast-meta.json`);
