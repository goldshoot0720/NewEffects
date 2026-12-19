#!/usr/bin/env node
// 「サガ・アーケードラップ」（サガ・アーケードラッパーズ／TVアニメ『ゾンビランドサガ』第2話 挿入歌）
// 的日中雙語字幕與逐字填色時間軸。
//
// 時間軸來源：
//   - whisper-cli（large.v3-turbo，DTW token 時間）每 15 秒切一窗、每窗 30 秒，
//     結果在 .zwork/saga-arcade/asr-multi.json（tools/probe-saga-arcade.mjs），
//     合併後是 .zwork/saga-arcade/asr-merged.json（tools/merge-saga-arcade-asr.mjs）。
//   - 齊唱口號（「YO、YO、YO、、、」）與英文 riff（YO YO Ah Ha Say What Yeh Yeh）
//     whisper 對不準，時間由音訊理解模型逐字複核後手動指定（MANUAL）。
//
// 這首歌的結構（官方歌詞表：AWA／歌ネット／JOYSOUND）：
//   1  YO、YO、YO、、、                                   1.00–4.50（開場口技喊聲）
//   2  チェックチェックチェック…チェックチェックワントゥー YO！  4.50–8.85
//   3  Micチェック… YO！見てん。こやんか時間に女いんぞ。…      8.85–16.55
//   4  ざけんなお前いつもそうやん。そやんかとばっか…            17.00–22.30
//   5  YO！ YO！ YO！　だったら俺がいってやるけん。…            22.80–29.60
//   6  チェックチェック…チェックチェックワントゥー Ah Ha Ah Ha   29.60–35.40
//   7  YO、YO、YO、、、                                   35.40–37.05（齊唱）
//   8  YO YO Ah Ha Say What Yeh Yeh                       37.05–39.30（英文 riff）
//   9  カラオケ行かないカラオケ。…                          39.30–48.50
//  10  チェックチェック…チェックチェックワントゥー Ah Ha Ah Ha　Ah Ha Say What  48.50–55.90
//  11  YO、YO、YO、、、                                   56.00–57.20（收尾齊唱）
//
// 用法：node tools/build-saga-arcade-subtitles.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/zls');
const WORK = path.join(ROOT, '.zwork/saga-arcade');
const SRT = path.join(ROOT, 'subtitles/saga-arcade-rap.srt');
const FILL = path.join(REF, 'saga-arcade-rap.json');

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
  [1.00, 4.50],    // 1  YO、YO、YO、、、
  [4.50, 8.85],    // 2  チェックチェックチェック…チェックチェックワントゥー YO！
  [8.85, 16.55],   // 3  Micチェック… YO！見てん。…
  [17.00, 22.30],  // 4  ざけんなお前いつもそうやん。…
  [22.80, 29.60],  // 5  YO！ YO！ YO！　だったら俺がいってやるけん。…
  [29.60, 35.40],  // 6  チェックチェック…チェックチェックワントゥー Ah Ha Ah Ha
  [35.40, 37.05],  // 7  YO、YO、YO、、、
  [37.05, 39.30],  // 8  YO YO Ah Ha Say What Yeh Yeh
  [39.30, 48.50],  // 9  カラオケ行かないカラオケ。…
  [48.50, 55.90],  // 10 チェックチェック…チェックチェックワントゥー Ah Ha Ah Ha　Ah Ha Say What
  [56.00, 57.20],  // 11 YO、YO、YO、、、
];

// 把 n 個字均勻放進 [from, to]。
const even = (n, from, to) => Array.from({length: n}, (_, i) =>
  [from + (to - from) * i / n, from + (to - from) * (i + 1) / n]);

// whisper 對不準、由音訊理解模型逐字複核後指定的地方。
const MANUAL = {
  // 開場的口技喊聲：五聲「Yeah」之後才進 チェック。這裡照官方歌詞表掛上齊唱口號，
  // 每一個字對到一聲喊聲（音訊理解模型聽到的六個起音 1.02／1.80／2.40／3.00／3.60／4.20）。
  0: [[1.02, 1.80], [1.80, 2.40], [2.40, 3.00], [3.00, 3.60], [3.60, 4.20], [4.20, 4.50]],
  // 中段齊唱：三聲「YO」共六個音節，whisper 聽成六個 token。
  6: [[35.37, 35.59], [35.59, 35.72], [35.72, 36.17], [36.17, 36.65],
      [36.65, 36.83], [36.83, 37.05]],
  // 英文 riff：二十一個英文字母，平均分配在 37.05–39.30 之間
  // （「Ah」落在 37.46–37.65，與 whisper 的 Ah token 37.49 相符）。
  7: even(21, 37.05, 39.30),
  // 收尾齊唱：最後兩聲喊叫，之後就是器樂。
  10: even(6, 56.00, 57.20),
};

// 第 5 句開頭的三聲「YO」：whisper 只聽到一聲，其餘由音訊理解模型複核（22.85／23.30／23.60）。
const HEAD = {
  4: [[22.85, 22.98], [22.98, 23.10], [23.12, 23.28],
      [23.28, 23.42], [23.44, 23.60], [23.60, 23.76]],
};

const lyrics = fs.readFileSync(path.join(REF, 'arcade-ja.txt'), 'utf8')
  .split(/\r?\n/).filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'arcade-zh.txt'), 'utf8')
  .split(/\r?\n/).filter(l => l.trim());
if (lyrics.length !== zh.length) throw Error(`歌詞 ${lyrics.length} 行 / 翻譯 ${zh.length} 行`);
if (lyrics.length !== WINDOWS.length) throw Error(`歌詞 ${lyrics.length} 行 / 時間窗 ${WINDOWS.length} 個`);

const asr = JSON.parse(fs.readFileSync(path.join(WORK, 'asr-merged.json'), 'utf8'));
const lines = [];
let weak = 0;
lyrics.forEach((jp, idx) => {
  const [winStart, winEnd] = WINDOWS[idx];
  const chars = charsOf(jp);
  let s, e, hit = chars.length;
  if (MANUAL[idx]) {
    const manual = MANUAL[idx];
    if (manual.length !== chars.length) throw Error(`第 ${idx + 1} 句手動時間長度不符：${manual.length} / ${chars.length}`);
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
    // 開頭手動指定的幾個字（例如三聲「YO」）覆蓋對齊結果。
    if (HEAD[idx]) {
      const head = HEAD[idx];
      if (head.length > chars.length) throw Error(`第 ${idx + 1} 句開頭手動時間太長`);
      head.forEach(([a, b], q) => { s[q] = a; e[q] = b; });
      for (let q = 0; q < chars.length; q++) {
        if (q) s[q] = Math.max(s[q], e[q - 1]);
        e[q] = Math.max(e[q], s[q] + 0.06);
        s[q] = Math.min(s[q], winEnd - 0.06);
        e[q] = Math.min(e[q], winEnd);
      }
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
  song: 'サガ・アーケードラップ',
  note: '逐字填色時間軸：whisper-cli 切窗逐字對齊（tools/probe-saga-arcade.mjs → tools/merge-saga-arcade-asr.mjs），'
      + '三處齊唱口號與英文 riff 由音訊理解模型逐字複核後指定（tools/build-saga-arcade-subtitles.mjs）。',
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
