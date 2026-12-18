#!/usr/bin/env node
// 「さらば」（キンモクセイ／長瀬有花カバー）の逐語填色時間軸を作る。
//
// 入力：
//   assets/ref/atashinchi/asr-cues.json   句ごとの whisper-cli token 時間戳
//   assets/ref/atashinchi/lyrics-ja.txt    21 行の日本語歌詞
// 出力：
//   assets/ref/atashinchi/saraba.json      每句 start/end 與逐字 [起,訖]
//
// 對齊方式：歌詞的每個字與 token 的每個字做 Levenshtein 對齊，對上的字沿用 token 的時間；
// 對不上的字在前後兩個對上的字之間平均分配（句頭接句首、句尾接句尾）。
//
// 用法：node tools/build-saraba-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/atashinchi');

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
  let i = n, j = m;
  const pairs = [];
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

const cues = JSON.parse(fs.readFileSync(path.join(REF, 'asr-cues.json'), 'utf8'));
const lines = [];
let weak = 0;
for (const cue of cues.lines) {
  const chars = charsOf(cue.jp);
  // token 逐字：token 的時間在整個 token 內平均分配
  const asrChars = [], asrS = [], asrE = [];
  for (const t of cue.tokens) {
    const cs = [...t.w].map(norm).filter(c => !SKIP_FILL.test(c));
    if (!cs.length) continue;
    const span = Math.max(0.06, t.e - t.s);
    cs.forEach((c, k) => {
      asrChars.push(c);
      asrS.push(t.s + span * k / cs.length);
      asrE.push(t.s + span * (k + 1) / cs.length);
    });
  }
  const s = new Array(chars.length).fill(null);
  const e = new Array(chars.length).fill(null);
  let hit = 0;
  for (const [lj, ai] of align(chars, asrChars)) {
    if (asrChars[ai] !== chars[lj] || s[lj] != null) continue;
    s[lj] = asrS[ai];
    e[lj] = asrE[ai];
    hit++;
  }
  const ratio = hit / Math.max(1, chars.length);
  if (hit === 0) {
    console.warn(`第 ${cue.i} 句對不到任何字：${cue.jp}`);
    continue;
  }
  // 對不上的字：在前後對上的字之間平均分配
  let k = 0;
  while (k < chars.length) {
    if (s[k] != null) { k++; continue; }
    let j = k;
    while (j < chars.length && s[j] == null) j++;
    const a = k ? e[k - 1] : (j < chars.length ? s[j] - 0.5 * (j - k) : (asrS[0] ?? 0));
    const b = j < chars.length ? s[j] : a + 0.5 * (j - k);
    const step = (b - a) / Math.max(1, j - k);
    for (let q = k; q < j; q++) { s[q] = a + step * (q - k); e[q] = a + step * (q - k + 1); }
    k = j;
  }
  // 單調、每字至少 60ms
  for (let q = 0; q < chars.length; q++) {
    if (q) s[q] = Math.max(s[q], e[q - 1]);
    e[q] = Math.max(e[q], s[q] + 0.06);
  }
  const start = s[0], end = e[e.length - 1];
  lines.push({
    i: lines.length, jp: cue.jp,
    start: +start.toFixed(3), end: +end.toFixed(3),
    ...(ratio < 0.9 ? {note: `matched ${hit}/${chars.length}`} : {}),
    t: s.map((v, q) => [+v.toFixed(3), +e[q].toFixed(3)]),
  });
  if (ratio < 0.9) weak++;
  console.log(`${String(cue.i).padStart(2)} ${start.toFixed(2)}-${end.toFixed(2)} hit=${hit}/${chars.length}  ${cue.jp.slice(0, 30)}`);
}

fs.writeFileSync(path.join(REF, 'saraba.json'), JSON.stringify({
  song: 'さらば',
  note: '逐字填色時間軸：以 whisper-cli 的逐字時間對齊每一句（tools/build-saraba-fill.mjs）。',
  lines,
}, null, 1) + '\n');
console.log(`→ assets/ref/atashinchi/saraba.json（${lines.length} 句，需要人工確認 ${weak} 句）`);
