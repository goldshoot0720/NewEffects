#!/usr/bin/env node
// 「全力少年」（スキマスイッチ／TwinCrew カバー）の逐字填色時間軸を作る。
//
// 入力：
//   .zwork/zenryokushonen/asr-dtw.json      whisper-cli（large-v3-turbo, DTW）の逐字 token 時間
//   assets/ref/hachinai/zenryokushonen-lyrics-ja.txt  25 行日文歌詞
// 出力：
//   assets/ref/hachinai/zenryokushonen.json   每句 start/end 與逐字 [起,訖]
//
// 對齊方式：歌詞的每個字與 ASR 的每個字做一次 Levenshtein 對齊（整首一起對），
// 對上的字沿用 token 的時間；對不上的字再依所在位置補時間：
//   ・句中的字：在前後對上的字之間平均分配。
//   ・句首的字：排在該句第一個對上的字之前（不能往回拉到前一句的尾巴，
//     否則 14 秒的間奏會被算進這一句）。
//   ・句尾的字：排在該句最後一個對上的字之後，並在下一句起唱前收尾。
//
// 用法：node tools/build-zenryokushonen-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/hachinai');
const ASR = path.join(root, '.zwork/zenryokushonen/asr-dtw.json');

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
  if (!n || !m) return [];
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

const lyrics = fs.readFileSync(path.join(REF, 'zenryokushonen-lyrics-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
const raw = JSON.parse(fs.readFileSync(ASR, 'utf8'));
const segments = raw.transcription || [];

// 開場的間奏會被 whisper 幻聽成「作詞・作曲・編曲 初音ミク」，
// 歌聲結束後又會重複同一句。這裡用歌詞頭尾各一句找出真正的歌聲區段。
const overlap = (a, b) => {
  const set = new Set(charsOf(b));
  let hit = 0;
  for (const c of charsOf(a)) if (set.has(c)) hit++;
  return hit;
};
const first = Math.max(0, segments.findIndex(s => overlap(s.text, lyrics[0]) >= 3));
let last = segments.length - 1;
for (let i = segments.length - 1; i >= first; i--) {
  if (overlap(segments[i].text, lyrics[lyrics.length - 1]) >= 3) { last = i; break; }
}
const used = segments.slice(first, last + 1);

const asrChars = [], asrS = [], asrE = [];
for (const seg of used) {
  for (const t of seg.tokens || []) {
    const w = (t.text || '').trim();
    if (!w || w.startsWith('[')) continue;      // [_BEG_] / [_TT_*] は標記
    const cs = [...w].map(norm).filter(c => !SKIP_FILL.test(c));
    if (!cs.length) continue;
    const s = (t.offsets?.from ?? 0) / 1000;
    const e = (t.offsets?.to ?? 0) / 1000;
    const span = Math.max(0.06, e - s);
    cs.forEach((c, k) => {
      asrChars.push(c);
      asrS.push(s + span * k / cs.length);
      asrE.push(s + span * (k + 1) / cs.length);
    });
  }
}

const lineChars = lyrics.map(charsOf);
const flat = lineChars.flat();
const bounds = [];
{
  let c0 = 0;
  for (const chars of lineChars) {
    bounds.push([c0, c0 + chars.length]);
    c0 += chars.length;
  }
}

const s = new Array(flat.length).fill(null);
const e = new Array(flat.length).fill(null);
const matched = new Array(flat.length).fill(false);
let hit = 0;
for (const [lj, ai] of align(flat, asrChars)) {
  if (asrChars[ai] !== flat[lj] || matched[lj]) continue;
  s[lj] = asrS[ai];
  e[lj] = asrE[ai];
  matched[lj] = true;
  hit++;
}
console.log(`ASR ${asrChars.length} 字 / 歌詞 ${flat.length} 字，對上 ${hit} 字`);

const STEP = 0.16;
// 句首：排在該句第一個對上的字之前
for (const [b0, b1] of bounds) {
  let firstIdx = -1;
  for (let q = b0; q < b1; q++) if (matched[q]) { firstIdx = q; break; }
  if (firstIdx < 0 || firstIdx === b0) continue;
  const base = Math.max(s[firstIdx] - STEP * (firstIdx - b0), b0 ? e[b0 - 1] + 0.005 : 0);
  for (let q = b0; q < firstIdx; q++) {
    s[q] = base + STEP * (q - b0);
    e[q] = s[q] + STEP;
    matched[q] = true;
  }
}
// 句尾：排在該句最後一個對上的字之後，下一句起唱前收尾
for (const [b0, b1] of bounds) {
  let lastIdx = -1;
  for (let q = b1 - 1; q >= b0; q--) if (matched[q]) { lastIdx = q; break; }
  if (lastIdx < 0 || lastIdx === b1 - 1) continue;
  const base = e[lastIdx] + 0.01;
  const next = bounds.find(([n0]) => n0 >= b1);
  let limit = Infinity;
  if (next) {
    for (let q = next[0]; q < next[1]; q++) {
      if (matched[q]) { limit = s[q] - 0.005; break; }
    }
  }
  const step = Math.min(STEP, Math.max(0.05, (limit - base) / (b1 - 1 - lastIdx)));
  for (let q = lastIdx + 1; q < b1; q++) {
    s[q] = base + step * (q - lastIdx - 1);
    e[q] = s[q] + step;
    matched[q] = true;
  }
}
// 句中的字：在前後對上的字之間平均分配
let k = 0;
while (k < flat.length) {
  if (matched[k]) { k++; continue; }
  let j = k;
  while (j < flat.length && !matched[j]) j++;
  const a = k ? e[k - 1] : (j < flat.length ? Math.max(0, s[j] - 0.4 * (j - k)) : 0);
  const b = j < flat.length ? s[j] : a + 0.4 * (j - k);
  const step = (b - a) / Math.max(1, j - k);
  for (let q = k; q < j; q++) { s[q] = a + step * (q - k); e[q] = a + step * (q - k + 1); }
  k = j;
}
// 單調、每字至少 60ms
for (let q = 0; q < flat.length; q++) {
  if (q) s[q] = Math.max(s[q], e[q - 1]);
  e[q] = Math.max(e[q], s[q] + 0.06);
}

const lines = [];
let weak = 0;
let cursor = 0;
for (const [li, chars] of lineChars.entries()) {
  const ts = [];
  for (let q = 0; q < chars.length; q++) ts.push([s[cursor + q], e[cursor + q]]);
  cursor += chars.length;
  const ratio = ts.filter(([a, b]) => b > a).length / Math.max(1, chars.length);
  if (ratio < 0.9) weak++;
  lines.push({
    i: li, jp: lyrics[li],
    start: +ts[0][0].toFixed(3), end: +ts[ts.length - 1][1].toFixed(3),
    t: ts.map(([a, b]) => [+a.toFixed(3), +b.toFixed(3)]),
  });
  console.log(`${String(li + 1).padStart(2)} ${ts[0][0].toFixed(2)}-${ts[ts.length - 1][1].toFixed(2)}  ${lyrics[li]}`);
}

fs.writeFileSync(path.join(REF, 'zenryokushonen.json'), JSON.stringify({
  song: '全力少年',
  note: '逐字填色時間軸：以 whisper-cli（large-v3-turbo, DTW）的逐字時間對齊每一句（tools/build-zenryokushonen-fill.mjs）。',
  lines,
}, null, 1) + '\n');
console.log(`→ assets/ref/hachinai/zenryokushonen.json（${lines.length} 句，需要人工確認 ${weak} 句）`);

// 中日雙語 SRT：歌詞卡比人聲早 0.2 秒上卡（人聲即將進入時先放歌詞卡、只開始填第一個字），
// 唱完再多留 0.45 秒，但不會蓋到下一句的起唱。
const LEAD = 0.2;
const TAIL = 0.45;
const zh = fs.readFileSync(path.join(REF, 'zenryokushonen-lyrics-zh.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
if (zh.length !== lines.length) throw new Error(`翻譯 ${zh.length} 行，歌詞 ${lines.length} 行`);
const stamp = t => {
  const ms = Math.round(Math.max(0, t) * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
const srt = lines.map((line, i) => {
  const next = lines[i + 1];
  const start = Math.max(0, line.start - LEAD);
  const limit = next ? next.start - LEAD - 0.05 : line.end + TAIL;
  const end = Math.max(start + 0.4, Math.min(line.end + TAIL, limit));
  return `${i + 1}\n${stamp(start)} --> ${stamp(end)}\n${line.jp}\n${zh[i]}\n`;
}).join('\n');
const srtPath = path.join(root, 'subtitles/全力少年.srt');
fs.writeFileSync(srtPath, srt);
console.log(`→ subtitles/全力少年.srt（${lines.length} 句）`);

