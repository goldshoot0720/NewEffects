#!/usr/bin/env node
// 「バタフライエフェクト」（私立恵比寿中学／TVアニメ『龍ヶ嬢七々々の埋蔵金』OP）的
// 日中雙語字幕與逐字填色時間軸。
//
// 時間軸來源：
//   - whisper-cli（large.v3-turbo，DTW token 時間）切窗跑整首，結果在
//     .zwork/butterfly/asr-fixed.json（tools/patch-butterfly-asr.py 合成）。
//   - 開頭 27.4 秒與結尾 225 秒以後由音訊理解模型複核：開頭第一句唱的是
//     「This morning 目覚めた瞬間」（人聲 27.4 秒進來），結尾三句是
//     「信じてよ / Beautiful dreamer / 「私」はここだよ / 信じたい / Beautiful dreamer」。
//     官方歌詞表把這兩處寫成片假名（ディス モー二ング、ビューティフルドリーマー），
//     字幕照官方歌詞表走。
//   - 152–176 秒與 204–225 秒是器樂，不掛字幕。
//
// 用法：node tools/build-butterfly-subtitles.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/nanana');
const SRT = path.join(ROOT, 'subtitles/butterfly-effect.srt');
const FILL = path.join(REF, 'butterfly-effect.json');

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完之後歌詞卡再多留 0.45 秒

// pv.js 的 SKIP_FILL：空白與標點不唱，也不佔填色時間。
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
const norm = c => {
  c = c.normalize('NFKC');
  if (c >= '\uFF61' && c <= '\uFF9F') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};
const charsOf = text => [...text].filter(c => !SKIP_FILL.test(c)).map(norm);

function align(lyric, asr) {
  const n = asr.length, m = lyric.length;
  const INF = 1e9;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = [];
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(0);
    cur[0] = i;
    const row = new Uint8Array(m + 1);
    for (let j = 1; j <= m; j++) {
      const cost = asr[i - 1] === lyric[j - 1] ? 0 : 1;
      let best = prev[j - 1] + cost, step = 0;
      if (prev[j] + 1 < best) { best = prev[j] + 1; step = 1; }
      if (cur[j - 1] + 1 < best) { best = cur[j - 1] + 1; step = 2; }
      cur[j] = best;
      row[j] = step;
    }
    back.push(row);
    prev = cur;
  }
  const pairs = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    const step = back[i - 1][j];
    if (step === 0) {
      if (asr[i - 1] === lyric[j - 1]) pairs.push([j - 1, i - 1]);
      i--; j--;
    } else if (step === 1) i--;
    else j--;
  }
  return pairs.reverse();
}

// 每句的時間窗（起唱、唱完）。逐句對過音訊，不是等分推算。
const WINDOWS = [
  [27.40, 30.00],  // 1  ディス モー二ング…目覚めた瞬間（人聲 27.4 秒進來）
  [30.01, 33.00],  // 2  何？これ？見たことないわ
  [33.01, 35.80],  // 3  エントリー！自ら「ステージ1」
  [36.01, 39.00],  // 4  On your mark！！ Get set！！ アドベンチャー！
  [39.01, 41.98],  // 5  世の中そんなにあまくない
  [42.00, 44.82],  // 6  あれ？これ？なんか見たような
  [44.84, 47.60],  // 7  ゴールと思ったその「ステージ2」
  [47.78, 51.24],  // 8  Next！！「ステージ」ループ アドベンチャー！
  [51.30, 52.05],  // 9  (say go！！)
  [52.10, 54.40],  // 10 蠢くこの今がDestiny
  [54.40, 56.40],  // 11 光と影の　ジブラ　パレード
  [56.98, 59.76],  // 12 とある途上にて「キミ」は誰？
  [60.40, 62.90],  // 13 霧深く　ガラスの残像
  [62.90, 67.12],  // 14 Justify！！ 誓った「One Way！！」
  [67.14, 69.60],  // 15 バタフライエフェクトが生む
  [69.62, 72.81],  // 16 鮮やかコントラスト「終わり」と「誕生」
  [73.02, 75.40],  // 17 Same Storyは2つとない
  [75.42, 78.14],  // 18 二度と戻らない　ならば進もう
  [78.14, 82.36],  // 19 願いが叶う　その時　褪せてく「記憶」
  [82.53, 83.22],  // 20 生まれる「記憶」
  [83.80, 86.76],  // 21 想いはクルクル巡る
  [86.78, 88.10],  // 22 また出逢える(あえる)日の
  [88.42, 89.90],  // 23 キミ「ア-イ-シ-テ-ル」
  [94.00, 105.30], // 24 ナイショ。カクレ「メランコリック」
  [105.30, 107.46],// 25 えっ？これ？不思議トリッキー
  [107.48, 110.10],// 26 「勝負あり！」と吐いたその瞬間
  [110.12, 113.95],// 27 Next！！「ステージ」再度アドベンチャー！
  [113.95, 114.60],// 28 (say go！！)
  [114.60, 116.90],// 29 スペアーのないこの「私」の
  [116.93, 119.60],// 30 かけがえのない「熱情」の日々
  [119.90, 121.90],// 31 蜜の味は　夢か？幻？
  [121.90, 125.60],// 32 闇に咲く　メタリックハート
  [125.77, 128.68],// 33 Memorial！！　確固たる「My Way！！」
  [129.12, 132.18],// 34 バタフライエフェクトに見る
  [132.43, 135.18],// 35 心の名前「別れ」と「出逢い」
  [135.39, 137.28],// 36 Same Wayは2つとない
  [137.73, 140.22],// 37 決して戻らない　故に進もう
  [140.71, 144.08],// 38 願いが叶う　その時　生まれる「奇蹟」
  [144.25, 145.33],// 39 消えてく「軌跡」
  [145.51, 149.20],// 40 導はグングンとばす
  [149.23, 150.64],// 41 振り向きはしない
  [150.95, 152.22],// 42 キミ「ア-イ-シ-テ-ル」
  [176.02, 178.99],// 43 バタフライエフェクトの果て
  [178.99, 183.36],// 44 鮮やかコントラスト「終わり」と「誕生」
  [183.36, 187.50],// 45 Same Storyは2つとない
  [187.50, 190.40],// 46 二度と戻らない　ならば進もう
  [190.40, 194.25],// 47 願いが叶う　その時　褪せてく「記憶」
  [194.25, 196.00],// 48 生まれる「記憶」
  [196.00, 199.10],// 49 想いはクルクル巡る
  [199.10, 201.07],// 50 また出逢(あえる)よね
  [201.07, 202.48],// 51 キミだけを
  [202.48, 204.00],// 52 「ア-イ-シ-テ-ル」
  [225.00, 230.00],// 53 信じてよ　ビューティフルドリーマー！（英文 Beautiful dreamer）
  [230.00, 234.00],// 54 「私」はここだよ
  [235.00, 242.50],// 55 信じたい　ビューティフルドリーマー！！
];

const lyrics = fs.readFileSync(path.join(REF, 'lyrics-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'lyrics-zh.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
if (lyrics.length !== zh.length) throw Error(`歌詞 ${lyrics.length} 行 / 翻譯 ${zh.length} 行`);
if (lyrics.length !== WINDOWS.length) throw Error(`歌詞 ${lyrics.length} 行 / 時間窗 ${WINDOWS.length} 個`);

const asr = JSON.parse(fs.readFileSync(path.join(ROOT, '.zwork/butterfly/asr-fixed.json'), 'utf8'));
const lines = [];
let weak = 0;
lyrics.forEach((jp, idx) => {
  const [winStart, winEnd] = WINDOWS[idx];
  const chars = charsOf(jp);
  // 只取這句時間窗內的 token。
  const tokens = asr.filter(t => t.end > winStart - 0.4 && t.start < winEnd + 0.4);
  const asrChars = [], asrS = [], asrE = [];
  for (const t of tokens) {
    const cs = [...t.text].map(norm).filter(c => !SKIP_FILL.test(c));
    if (!cs.length) continue;
    const span = Math.max(0.05, t.end - t.start);
    cs.forEach((c, k) => {
      asrChars.push(c);
      asrS.push(t.start + span * k / cs.length);
      asrE.push(t.start + span * (k + 1) / cs.length);
    });
  }
  const s = new Array(chars.length).fill(null);
  const e = new Array(chars.length).fill(null);
  let hit = 0;
  for (const [lj, ai] of align(chars, asrChars)) {
    if (asrChars[ai] !== chars[lj] || s[lj] != null) continue;
    s[lj] = Math.min(winEnd, Math.max(winStart, asrS[ai]));
    e[lj] = Math.min(winEnd, Math.max(winStart, asrE[ai]));
    hit++;
  }
  // 對不上的字：在前後對上的字之間平均分配。
  let k = 0;
  while (k < chars.length) {
    if (s[k] != null) { k++; continue; }
    let j = k;
    while (j < chars.length && s[j] == null) j++;
    const a = k ? e[k - 1] : winStart;
    const b = j < chars.length ? s[j] : winEnd;
    const step = (b - a) / Math.max(1, j - k);
    for (let q = k; q < j; q++) { s[q] = a + step * (q - k); e[q] = a + step * (q - k + 1); }
    k = j;
  }
  // 單調、每字至少 60 毫秒，整句不超出時間窗。
  for (let q = 0; q < chars.length; q++) {
    if (q) s[q] = Math.max(s[q], e[q - 1]);
    e[q] = Math.max(e[q], s[q] + 0.06);
    s[q] = Math.min(s[q], winEnd - 0.06);
    e[q] = Math.min(e[q], winEnd);
  }
  const start = winStart, end = winEnd;
  const ratio = hit / Math.max(1, chars.length);
  if (ratio < 0.6) weak++;
  lines.push({
    i: idx, jp,
    start: +start.toFixed(3), end: +end.toFixed(3),
    ...(ratio < 0.85 ? {note: `matched ${hit}/${chars.length}`} : {}),
    t: s.map((v, q) => [+v.toFixed(3), +e[q].toFixed(3)]),
  });
  console.log(`${String(idx + 1).padStart(2)} ${start.toFixed(2)}-${end.toFixed(2)} hit=${hit}/${chars.length}  ${jp.slice(0, 30)}`);
});

fs.writeFileSync(FILL, JSON.stringify({
  song: 'バタフライエフェクト',
  note: '逐字填色時間軸：whisper-cli 切窗逐字對齊，時間窗逐句對過音訊（tools/build-butterfly-subtitles.mjs）。',
  lines,
}, null, 1) + '\n');

const ts = t => {
  const ms = Math.round(t * 1000);
  const p = (v, w = 2) => String(v).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
let prevEnd = 0;
const cues = lines.map((line, i) => {
  const next = lines[i + 1]?.start ?? line.end + 1.0;
  const start = Math.max(prevEnd, line.start - LEAD);
  let end = Math.min(next - 0.05, line.end + TAIL);
  if (end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  return {start, end, jp: line.jp, zh: zh[i]};
});
fs.mkdirSync(path.dirname(SRT), {recursive: true});
fs.writeFileSync(SRT, cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.jp}\n${c.zh}\n`).join('\n'));
console.log(`→ ${path.relative(ROOT, FILL)}（${lines.length} 句，${weak} 句對到的字少）`);
console.log(`→ ${path.relative(ROOT, SRT)}`);
