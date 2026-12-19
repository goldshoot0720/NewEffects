#!/usr/bin/env node
// 「ドライブイン鳥(フランシュシュ ver.)」（フランシュシュ／TVアニメ『ゾンビランドサガ』の
// CM 歌）の日中雙語字幕與逐字填色時間軸。
//
// 時間軸來源：
//   - whisper-cli（large.v3-turbo，DTW token 時間）整首跑一次，提示詞是官方歌詞，
//     結果在 .zwork/drive-in-tori/asr.json（tools/probe-drive-in-tori.mjs）。
//   - 「イェーイ！」與結尾的「コッコッ」「ドライブイン鳥」三處 whisper 對不準，
//     用音訊理解模型逐字複核後手動指定時間（MANUAL）。
//   - 全曲 19.6 秒之後是淡出，沒有人聲。
//
// 用法：node tools/build-drive-in-tori-subtitles.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/zls');
const SRT = path.join(ROOT, 'subtitles/drive-in-tori.srt');
const FILL = path.join(REF, 'drive-in-tori.json');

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
  [0.33, 6.16],   // 1  焼き鳥 1番 とりめし 2番 3はサラダで、4(よい)健康
  [6.16, 9.40],   // 2  5(いつ)もニコニコ鳥で満腹
  [9.40, 10.52],  // 3  イェーイ！
  [10.52, 12.31], // 4  新鮮 美味しい 楽しい
  [12.31, 16.05], // 5  みんなで行こう 今日も元気だ
  [16.05, 16.85], // 6  コッコッ！
  [17.05, 19.55], // 7  ドライブイン鳥
];

// whisper 對不準的三處，時間由音訊理解模型逐字複核後指定。
const MANUAL = {
  // コッコッ：三段擬聲和聲（コ・ッ・コッ），沒有「ケ」音，16.05–16.85。
  5: [[16.05, 16.30], [16.30, 16.45], [16.45, 16.72], [16.72, 16.85]],
  // ドライブイン鳥：一個字一個字唱開，「鳥」拖兩個音（と・り）。
  6: [[17.02, 17.28], [17.28, 17.57], [17.57, 17.85], [17.85, 18.13],
      [18.13, 18.41], [18.41, 18.69], [18.69, 19.51]],
};

const lyrics = fs.readFileSync(path.join(REF, 'drive-in-tori-lyrics-ja.txt'), 'utf8')
  .split(/\r?\n/).filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'drive-in-tori-lyrics-zh.txt'), 'utf8')
  .split(/\r?\n/).filter(l => l.trim());
if (lyrics.length !== zh.length) throw Error(`歌詞 ${lyrics.length} 行 / 翻譯 ${zh.length} 行`);
if (lyrics.length !== WINDOWS.length) throw Error(`歌詞 ${lyrics.length} 行 / 時間窗 ${WINDOWS.length} 個`);

const asr = JSON.parse(fs.readFileSync(path.join(ROOT, '.zwork/drive-in-tori/asr.json'), 'utf8'));
const lines = [];
let weak = 0;
lyrics.forEach((jp, idx) => {
  const [winStart, winEnd] = WINDOWS[idx];
  const chars = charsOf(jp);
  let s, e, hit = chars.length;
  if (MANUAL[idx]) {
    const manual = MANUAL[idx];
    if (manual.length !== chars.length) throw Error(`第 ${idx + 1} 句手動時間長度不符`);
    s = manual.map(x => x[0]);
    e = manual.map(x => x[1]);
  } else {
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
    s = new Array(chars.length).fill(null);
    e = new Array(chars.length).fill(null);
    hit = 0;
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
  }
  const ratio = hit / Math.max(1, chars.length);
  if (ratio < 0.6) weak++;
  lines.push({
    i: idx, jp,
    start: +winStart.toFixed(3), end: +winEnd.toFixed(3),
    ...(ratio < 0.85 ? {note: `matched ${hit}/${chars.length}`} : {}),
    t: s.map((v, q) => [+v.toFixed(3), +e[q].toFixed(3)]),
  });
  console.log(`${String(idx + 1).padStart(2)} ${winStart.toFixed(2)}-${winEnd.toFixed(2)} hit=${hit}/${chars.length}  ${jp.slice(0, 30)}`);
});

fs.writeFileSync(FILL, JSON.stringify({
  song: 'ドライブイン鳥',
  note: '逐字填色時間軸：whisper-cli 整首對齊官方歌詞（tools/probe-drive-in-tori.mjs），'
      + '「イェーイ」「コッコッ」「ドライブイン鳥」三處由音訊理解模型逐字複核後指定。',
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
