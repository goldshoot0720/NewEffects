#!/usr/bin/env node
// 「上を向いて歩こう covered by 午前二時のねむ」的中日雙語字幕與逐字填色時間軸。
//
// 時間軸來源：
//   - whisper-cli（large.v3-turbo，DTW token 時間）跑整首，再對尾奏切窗重跑一次，
//     結果在 .zwork/nemu/asr*.json（tools/asr-window.mjs）。
//   - 每句的起訖時間窗逐句對過音訊（下面 WINDOWS）：詞級時間直接取自 ASR，
//     句內每個字與該時間窗內的 ASR 字做 Levenshtein 對齊，對上的字沿用 ASR 時間，
//     沒對上的字在前後對上的字之間平均分配。
//
// 用法：node tools/build-sukiyaki-subtitles.mjs
import fs from 'node:fs';
import path from 'node:path';
import {readBilingualLines} from './bilingual-lyrics.mjs';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/nemu');
const SRT = path.join(ROOT, 'subtitles/上を向いて歩こう covered by 午前二時のねむ.srt');
const FILL = path.join(ROOT, 'assets/ref/timings/nemu-sukiyaki.json');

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

/* 每句的時間窗（起唱、唱完）。逐句對過音訊，不是等分推算。
   第三欄是這句要用的 ASR 檔：整首的 asr.json 之外，弱對齊的句子另外用帶歌詞提示切窗重跑，
   提示讓 whisper 直接認出該句，逐字時間比整首的結果準。 */
const WINDOWS = [
  [0.10, 8.00],                    // 1  上を向いて歩こう
  [8.10, 14.00],                   // 2  涙がこぼれないように
  [14.10, 20.00],                  // 3  思い出す　春の日
  [20.10, 26.00, 'p4'],            // 4  一人ぽっちの夜
  [26.10, 34.00],                  // 5  上を向いて歩こう
  [34.10, 40.00, 'p6'],            // 6  にじんだ星をかぞえて
  [40.10, 46.00],                  // 7  思い出す　夏の日
  [46.10, 52.00, 'p8'],            // 8  一人ぽっちの夜
  [52.10, 60.00],                  // 9  幸せは雲の上に
  [60.10, 66.00],                  // 10 幸せは空の上に
  [66.10, 74.00],                  // 11 上を向いて歩こう
  [74.10, 80.00],                  // 12 涙がこぼれないように
  [80.10, 86.00],                  // 13 泣きながら歩く
  [86.10, 92.00, 'p14'],           // 14 一人ぽっちの夜
  [106.10, 112.00],                // 15 思い出す　秋の日（92–106 秒是間奏）
  [112.10, 118.00, 'p16'],         // 16 一人ぽっちの夜
  [118.10, 124.00, 'p17'],         // 17 悲しみは星のかげに
  [124.10, 133.00, 'p18'],         // 18 悲しみは月のかげに
  [133.02, 140.00, 'tail2', 'tail'],// 19 上を向いて歩こう（尾奏切窗）
  [140.02, 146.00, 'tail'],        // 20 涙がこぼれないように
  [145.60, 152.20, 'p21'],         // 21 泣きながら歩く
  [152.10, 162.00],                // 22 一人ぽっちの夜
  [162.10, 163.98]                 // 23 一人ぽっちの夜（末句在 MV 與音檔都唱了兩次）
];

/* ASR token：整首一份，弱對齊的句子另有帶提示的切窗 */
const ASR_FILES = {
  base: '.zwork/nemu/asr.json',
  p4: '.zwork/nemu/p4.json',
  p6: '.zwork/nemu/p6.json',
  p8: '.zwork/nemu/p8.json',
  p14: '.zwork/nemu/p14.json',
  p16: '.zwork/nemu/p16.json',
  p17: '.zwork/nemu/p17.json',
  p18: '.zwork/nemu/p18.json',
  p21: '.zwork/nemu/p21.json',
  tail: '.zwork/nemu/asr-tail.json',
  tail2: '.zwork/nemu/asr-tail2.json'
};
function loadAsr(name){
  const file = path.join(ROOT, ASR_FILES[name] || ASR_FILES.base);
  if(!fs.existsSync(file)) return [];
  const tokens = [];
  for(const seg of JSON.parse(fs.readFileSync(file, 'utf8'))){
    for(const w of seg.words || []){
      const text = (w.w || seg.text || '').trim();
      if(!text) continue;
      tokens.push({text, start: w.s, end: w.e});
    }
  }
  return tokens.sort((a,b) => a.start - b.start);
}

/* Levenshtein 對齊：回傳 [歌詞字索引, ASR 字索引] */
function align(asr, lyric){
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

const lines = readBilingualLines(REF, 'ja');
const lyrics = lines.map(l => l.split('\n')[0]);
const zh = lines.map(l => l.split('\n')[1]);
if (lyrics.length !== WINDOWS.length) throw Error(`歌詞 ${lyrics.length} 行 / 時間窗 ${WINDOWS.length} 個`);

const asr = loadAsr("base");
console.log(`ASR token ${asr.length} 個`);

const out = [];
let weak = 0;
lyrics.forEach((jp, idx) => {
  const [winStart, winEnd, ...sources] = WINDOWS[idx];
  const chars = charsOf(jp);
  // 只取這句時間窗內的 token；指定了切窗檔就用那一份，否則用整首的
  const tokens = (sources.length ? sources.flatMap(loadAsr) : loadAsr('base'))
    .filter(t => t.end > winStart - 1.0 && t.start < winEnd + 1.0)
    .sort((a,b) => a.start - b.start);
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
  for (const [lj, ai] of align(asrChars, chars)) {
    if (asrChars[ai] !== chars[lj] || s[lj] != null) continue;
    s[lj] = Math.min(winEnd, Math.max(winStart, asrS[ai]));
    e[lj] = Math.min(winEnd, Math.max(winStart, asrE[ai]));
    hit++;
  }
  // 對不上的字：在前後對上的字之間平均分配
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
  // 單調、每字至少 60 毫秒，整句不超出時間窗
  for (let q = 0; q < chars.length; q++) {
    if (q) s[q] = Math.max(s[q], e[q - 1]);
    e[q] = Math.max(e[q], s[q] + 0.06);
    s[q] = Math.min(s[q], winEnd - 0.06);
    e[q] = Math.min(e[q], winEnd);
  }
  const ratio = hit / Math.max(1, chars.length);
  if (ratio < 0.6) weak++;
  out.push({
    i: idx, jp,
    start: +winStart.toFixed(3), end: +winEnd.toFixed(3),
    ...(ratio < 0.85 ? {note: `matched ${hit}/${chars.length}`} : {}),
    t: s.map((v, q) => [+v.toFixed(3), +e[q].toFixed(3)]),
  });
  console.log(`${String(idx + 1).padStart(2)} ${winStart.toFixed(2).padStart(7)}-${winEnd.toFixed(2).padStart(7)} hit=${hit}/${chars.length}  ${jp}`);
});

fs.mkdirSync(path.dirname(FILL), {recursive:true});
fs.writeFileSync(FILL, JSON.stringify({
  song: '上を向いて歩こう',
  note: '逐字填色時間軸：whisper-cli 對齊後逐句校對，時間窗逐句對過音訊（tools/build-sukiyaki-subtitles.mjs）。',
  lines: out,
}, null, 1) + '\n');

const ts = t => {
  const ms = Math.round(t * 1000);
  const p = (v, w = 2) => String(v).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
let prevEnd = 0;
const cues = out.map((line, i) => {
  const next = out[i + 1]?.start ?? line.end + 1.0;
  const start = Math.max(prevEnd, line.start - LEAD);
  let end = Math.min(next - 0.05, line.end + TAIL);
  if (end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  return {start, end, jp: line.jp, zh: zh[i]};
});
fs.mkdirSync(path.dirname(SRT), {recursive:true});
fs.writeFileSync(SRT, cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.jp}\n${c.zh}\n`).join('\n'));
console.log(`→ ${path.relative(ROOT, FILL)}（${out.length} 句，${weak} 句對到的字少）`);
console.log(`→ ${path.relative(ROOT, SRT)}`);
