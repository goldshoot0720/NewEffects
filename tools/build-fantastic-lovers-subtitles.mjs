#!/usr/bin/env node
// 「FANTASTIC LOVERS」（アイアンフリル／TVアニメ「ゾンビランドサガ」第1話挿入歌）
// 的日中雙語字幕與逐字填色時間軸。
//
// 時間軸來源：
//   - whisper-cli（large.v3-turbo，DTW token 時間）切窗跑整首，
//     結果在 .zwork/fantastic/asr-merged.json（tools/probe-fantastic.mjs +
//     tools/merge-fantastic-asr.mjs）。
//   - 每句的起訖時間窗逐句對過音訊（下面 WINDOWS）：主詞用 whisper 的詞級時間，
//     和聲與喊聲（Love Love Love、Fantastic！、ハイ！、Du-wa Du-wa…）另外用
//     帶歌詞提示的局部重跑核對過。
//   - 句內每個字與該時間窗內的 ASR 字做 Levenshtein 對齊：對上的字沿用 ASR 時間，
//     沒對上的字在前後對上的字之間平均分配。
//
// 用法：node tools/build-fantastic-lovers-subtitles.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/zls');
const SRT = path.join(ROOT, 'subtitles/fantastic-lovers.srt');
const FILL = path.join(REF, 'fantastic-lovers.json');

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;   // 唱完之後歌詞卡再多留 0.45 秒

// pv.js 的 SKIP_FILL：空白與標點不唱，也不佔填色時間。
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
const norm = c => {
  c = c.normalize('NFKC');
  if (c >= '\uFF61' && c <= '\uFF9F') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  if (c >= 'A' && c <= 'Z') c = String.fromCharCode(c.charCodeAt(0) + 0x20);
  return c;
};
const charsOf = text => [...text].filter(c => !SKIP_FILL.test(c)).map(norm);

// 每句的時間窗（起唱、唱完）。逐句對過音訊，不是等分推算。
const WINDOWS = [
  [0.88, 4.08],   // 1  恋は偉大らしい
  [4.08, 7.90],   // 2  キレイになれるし (Oh Yeah)
  [7.90, 11.25],  // 3  セカイ変わるらしい
  [11.25, 15.00], // 4  どこなの (Love Love Love)
  [15.00, 16.60], // 5  Fantastic！
  [16.80, 20.32], // 6  Just Fall in love (Ah-Ha)
  [20.32, 23.84], // 7  Just Fall in love
  [23.84, 27.90], // 8  Just Fall in love (Ah-Ha)
  [30.95, 33.60], // 9  電流が走ったの (ビビ)
  [33.55, 37.05], // 10 あなただと気付いたの
  [37.05, 41.35], // 11 夢にみた (Ah-Ha) 歴史的瞬間
  [41.35, 45.00], // 12 (Oh Yeah Oh Yeah) (Wao Wao)
  [45.00, 48.00], // 13 お友達だったのに (なぜ)
  [48.00, 51.20], // 14 ノーマークだったのに
  [51.20, 56.00], // 15 昨日とは (Ah-Ha) まるで違うひと
  [55.90, 58.60], // 16 (Du-wa Du-wa)
  [58.90, 61.70], // 17 夢なのかな
  [61.70, 65.40], // 18 あれ…夢なのかな？
  [65.40, 68.50], // 19 ままままさか
  [68.50, 72.50], // 20 ドキドキだもん！
  [72.50, 74.50], // 21 恋しちゃったみたい
  [74.50, 76.26], // 22 出会っちゃったみたい
  [76.26, 80.26], // 23 世界がうらやむような大恋愛
  [80.26, 81.60], // 24 致しましょう
  [81.60, 83.36], // 25 育みましょう
  [83.36, 88.90], // 26 愛と勇気でセカイを変えるの
  [88.90, 92.92], // 27 がんばりましょうね
  [92.92, 94.80], // 28 Fantastic！
  [94.80, 97.02], // 29 Just Fall in love (Ah-Ha)
  [97.02, 100.56],// 30 Just Fall in love
  [100.56, 104.06],// 31 Just Fall in love (Ah-Ha)
  [104.06, 111.70],// 32 親からの電話にも (リンリン)
  [111.70, 115.30],// 33 なぜかギクリとしちゃう
  [115.30, 119.70],// 34 悪いこと (Ah-Ha) 何もしてないのに
  [119.70, 122.50],// 35 (Du-wa Du-wa)
  [122.50, 125.50],// 36 意識しちゃう
  [125.50, 129.50],// 37 意識し暮らす
  [129.50, 132.38],// 38 ややややばい
  [132.38, 135.38],// 39 幸せかも～！
  [135.38, 138.48],// 40 見つっちゃってみたい
  [138.48, 140.32],// 41 キスしちゃってみたい
  [140.32, 144.20],// 42 人生変わるくらいの達成感
  [144.20, 145.66],// 43 叶えましょう
  [145.66, 147.12],// 44 繋がりましょう
  [147.12, 152.00],// 45 夢と努力でキレイを作るの
  [152.00, 157.00],// 46 ときめきましょうね
  [157.00, 158.00],// 47 Fantastic！
  [158.00, 160.00],// 48 ハイ！ハイ！ハイ！
  [160.00, 162.00],// 49 本気で本気の恋しよう
  [162.00, 163.20],// 50 ハイ！ハイ！ハイ！
  [163.20, 165.00],// 51 ほら全部で全部に恋しよう
  [165.00, 167.00],// 52 ハイ！ハイ！ハイ！
  [167.00, 169.20],// 53 本気で本気の恋しよう
  [169.20, 171.00],// 54 ハイ！ハイ！ハイ！
  [171.00, 173.50],// 55 楽しく行こうぜ Oh Yeah！
  [180.00, 185.00],// 56 恋しちゃったみたい
  [188.00, 190.00],// 57 出会っちゃったみたい（186 秒那裡是前一句的回聲）
  [190.00, 194.05],// 58 世界がうらやむような大恋愛
  [194.05, 195.01],// 59 致しましょう
  [195.01, 197.00],// 60 育みましょう
  [197.00, 200.00],// 61 愛と勇気があればいい
  [200.00, 202.00],// 62 見つっちゃってみたい
  [202.00, 204.00],// 63 キスしちゃってみたい
  [204.00, 208.00],// 64 人生変わるくらいの達成感
  [208.00, 209.00],// 65 叶えましょう
  [209.00, 211.18],// 66 繋がりましょう
  [211.18, 217.00],// 67 夢と努力でキレイを作るの
  [217.00, 220.10],// 68 ときめきましょうね
  [220.60, 223.00],// 69 Fantastic！
  [223.00, 226.00],// 70 Just Fall in love (Ah-Ha)
  [226.00, 228.50],// 71 Just Fall in love
  [228.50, 233.60],// 72 Just Fall in love (Ah-Ha)
];

function align(lyric, asr) {
  const n = asr.length, m = lyric.length;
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

const lyrics = fs.readFileSync(path.join(REF, 'lyrics-fantastic-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'lyrics-fantastic-zh.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
if (lyrics.length !== zh.length) throw Error(`歌詞 ${lyrics.length} 行 / 翻譯 ${zh.length} 行`);
if (lyrics.length !== WINDOWS.length) throw Error(`歌詞 ${lyrics.length} 行 / 時間窗 ${WINDOWS.length} 個`);

const asr = JSON.parse(fs.readFileSync(path.join(ROOT, '.zwork/fantastic/asr-merged.json'), 'utf8'));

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
  console.log(`${String(idx + 1).padStart(2)} ${start.toFixed(2).padStart(7)}-${end.toFixed(2).padStart(7)} hit=${hit}/${chars.length}  ${jp}`);
});

fs.writeFileSync(FILL, JSON.stringify({
  song: 'FANTASTIC LOVERS',
  note: '逐字填色時間軸：whisper-cli 切窗逐字對齊，時間窗逐句對過音訊（tools/build-fantastic-lovers-subtitles.mjs）。',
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
