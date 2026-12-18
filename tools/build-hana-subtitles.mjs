#!/usr/bin/env node
// 「世界に一つだけの花」（SMAP 原曲／松永依織 カバー）の字幕と逐字填色時間軸を組み立てる。
//
// 入力：
//   assets/ref/blitzwing/lyrics-ja.txt   38 行日文歌詞（使用者提供）
//   assets/ref/blitzwing/lyrics-zh.txt   38 行繁中翻譯
//   assets/ref/blitzwing/asr-ja.json     whisper-cli 的 token 時間戳
// 出力：
//   assets/ref/blitzwing/timings-ja.json  每句的起唱與收尾
//   assets/ref/blitzwing/fill-ja.json    每个字「開始唱／唱完」時間（pv.js 的卡拉OK填色）
//   subtitles/世界に一つだけの花.srt       日中雙語字幕
//
// 用法：node tools/build-hana-subtitles.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/blitzwing');
const SRT = path.join(ROOT, 'subtitles/世界に一つだけの花.srt');

// ASR 只留下有人聲的區間：0–28 秒是前奏，114–133 秒是間奏，兩段都沒有歌聲。
const ASR_FROM = 28.0;
const ASR_TO = 236.5;

const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'lyric-text.js'), 'utf8'), box);
const LyricText = box.window.LyricText;

const PUNCT = '、。・「」『』…,.';
function tokenize(text) {
  const out = []; let bk = false;
  const re = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|[A-Za-z0-9'’!?！？\-_~]+|./gsu;
  for (const m of text.matchAll(re)) {
    const c = m[0];
    if (m[1]) { out.push({t: m[1], ruby: m[2], bk, w: m[1].length + .3}); continue; }
    if ('［《[(（'.includes(c)) { bk = true; continue; }
    if ('］》])）'.includes(c)) { bk = false; continue; }
    if (/^\s$/u.test(c)) out.push({t: ' ', sp: true, bk, w: .5});
    else if (/^[A-Za-z0-9]/.test(c)) out.push({t: c, latin: true, bk, w: Math.max(1, c.length * .45)});
    else if (PUNCT.includes(c) || /^[!?！？\-_~]+$/.test(c)) out.push({t: c, bk, w: .3, punct: true});
    else out.push({t: c, bk, w: 1});
  }
  return out;
}

// pv.js 的 SKIP_FILL：空白與標點符號不唱，逐字時間裡也沒有它們。
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
const SKIP = /[\s、。,.!?！？☆★…「」『』()（）\-—~〜♪＆&・“”"'’]/;
function normChar(c) {
  c = c.normalize('NFKC');
  if (c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
}
function normChars(text) {
  const out = [];
  for (const c of text) { const n = normChar(c); if (SKIP.test(n)) continue; out.push(n); }
  return out;
}

function asrChars(words) {
  const chars = [], starts = [], ends = [];
  for (const w of words) {
    if (w.s < ASR_FROM || w.s > ASR_TO) continue;
    const cs = normChars(w.w);
    if (!cs.length) continue;
    const span = Math.max(1e-3, w.e - w.s);
    for (let i = 0; i < cs.length; i++) {
      chars.push(cs[i]);
      starts.push(w.s + span * i / cs.length);
      ends.push(w.s + span * (i + 1) / cs.length);
    }
  }
  return {chars, starts, ends};
}

function align(aChars, lChars) {
  const n = aChars.length, m = lChars.length, INF = 1 << 30;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = [];
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(INF);
    cur[0] = i;
    const row = new Uint8Array(m + 1);
    const ac = aChars[i - 1];
    for (let j = 1; j <= m; j++) {
      const cost = ac === lChars[j - 1] ? 0 : 1;
      const d = prev[j - 1] + cost, u = prev[j] + 1, l = cur[j - 1] + 1;
      let best = d, mv = 0;
      if (u < best) { best = u; mv = 1; }
      if (l < best) { best = l; mv = 2; }
      cur[j] = best; row[j] = mv;
    }
    back.push(row); prev = cur;
  }
  const si = new Array(m).fill(-1), ei = new Array(m).fill(-1);
  let i = n, j = m;
  while (i > 0 && j > 0) {
    const mv = back[i - 1][j];
    if (mv === 0) { si[j - 1] = i - 1; ei[j - 1] = i - 1; i--; j--; }
    else if (mv === 1) i--;
    else j--;
  }
  return {si, ei};
}

const lines = fs.readFileSync(path.join(REF, 'lyrics-ja.txt'), 'utf8')
  .split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
const zh = fs.readFileSync(path.join(REF, 'lyrics-zh.txt'), 'utf8')
  .split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
if (zh.length !== lines.length) throw new Error(`翻譯 ${zh.length} 行，歌詞 ${lines.length} 行`);

const asr = JSON.parse(fs.readFileSync(path.join(REF, 'asr-ja.json'), 'utf8'));
const {chars: aChars, starts: aStart, ends: aEnd} = asrChars(asr.words);

// 整首歌一次對齊：逐行對齊會讓重複的句子配到歌裡別的位置。
const lChars = [], owner = [];
const lineGlyphs = lines.map((line, li) => {
  const toks = tokenize(LyricText.clean(line)).filter(u => !u.sp);
  const glyphs = [];
  for (const u of toks) {
    for (const ch of u.t) {
      for (const c of normChars(ch)) { lChars.push(c); owner.push([li, glyphs.length]); glyphs.push(c); }
    }
  }
  return glyphs;
});
const {si, ei} = align(aChars, lChars);

const glyphStart = [], glyphEnd = [];
for (let li = 0; li < lines.length; li++) {
  glyphStart.push(new Array(lineGlyphs[li].length).fill(null));
  glyphEnd.push(new Array(lineGlyphs[li].length).fill(null));
}
lChars.forEach((_, k) => {
  if (si[k] < 0) return;
  const [li, gi] = owner[k];
  if (glyphStart[li][gi] == null || aStart[si[k]] < glyphStart[li][gi]) glyphStart[li][gi] = aStart[si[k]];
  if (glyphEnd[li][gi] == null || aEnd[ei[k]] > glyphEnd[li][gi]) glyphEnd[li][gi] = aEnd[ei[k]];
});

// 逐字時間：對不上的字（例如 ASR 把「-One」認成別的）用前後有對上的字內插。
const timings = [];
const fillLines = [];
let missing = 0;
for (let li = 0; li < lines.length; li++) {
  const N = lineGlyphs[li].length;
  const known = [];
  for (let gi = 0; gi < N; gi++) if (glyphStart[li][gi] != null) known.push(gi);
  if (!known.length) { missing++; console.error(`✗ 第 ${li + 1} 行完全對不上：${lines[li]}`); continue; }
  const times = [];
  for (let gi = 0; gi < N; gi++) {
    let s = glyphStart[li][gi], e = glyphEnd[li][gi];
    if (s == null) {
      const before = [...known].reverse().find(k => k < gi);
      const after = known.find(k => k > gi);
      const b = before != null ? glyphEnd[li][before] : null;
      const a = after != null ? glyphStart[li][after] : null;
      s = b != null && a != null ? (b + a) / 2 : (b ?? a);
      e = s;
    }
    if (e == null) e = s;
    times.push({s: +s.toFixed(3), e: +e.toFixed(3)});
  }
  const first = times[0].s, last = Math.max(...times.map(x => x.e));
  timings.push({i: li, jp: lines[li], start: +first.toFixed(3), end: +last.toFixed(3), final: true, hits: known.length});
  fillLines.push({
    i: li, jp: lines[li], zh: zh[li],
    start: +first.toFixed(3), end: +last.toFixed(3),
    t: times.map(x => [x.s, x.e]),
  });
}

// 中文翻譯的逐字時間：依日文的字位等比對應，字幕下方的中文才會跟著日文一起前進。
function zhTimes(line, jpTimes) {
  const toks = tokenize(LyricText.clean(line)).filter(u => !u.sp);
  const glyphs = [];
  for (const u of toks) for (const ch of u.t) if (!SKIP_FILL.test(ch)) glyphs.push(ch);
  if (!glyphs.length) return null;
  const s0 = jpTimes[0][0], e0 = jpTimes[jpTimes.length - 1][1];
  const span = Math.max(1e-3, e0 - s0);
  return glyphs.map((_, k) => {
    const p = s0 + span * (k + .5) / glyphs.length;
    let idx = 0;
    for (let i = 0; i < jpTimes.length; i++) if (jpTimes[i][1] >= p) { idx = i; break; }
    const prevEnd = idx > 0 ? jpTimes[idx - 1][1] : s0;
    const curStart = jpTimes[idx][0], curEnd = jpTimes[idx][1];
    const within = curEnd > curStart ? (p - curStart) / (curEnd - curStart) : .5;
    const s = prevEnd + (curStart - prevEnd) * (within >= 1 ? 1 : within);
    return [+s.toFixed(3), +s.toFixed(3)];
  });
}
for (const l of fillLines) {
  const z = zhTimes(l.zh, l.t);
  if (z) l.z = z;
}

// 逐字時間要單調遞增，且不越過下一句的起唱：ASR 在段落邊界會把字壓成同一個時間。
for (let i = 0; i < fillLines.length; i++) {
  const l = fillLines[i];
  const next = fillLines[i + 1];
  const limit = next ? next.start - 0.05 : l.end + 1.0;
  for (let k = 0; k < l.t.length; k++) {
    const prev = k > 0 ? l.t[k - 1][1] : l.t[0][0];
    let s = Math.max(l.t[k][0], prev);
    let e = Math.max(l.t[k][1], s);
    if (e > limit) e = limit;
    if (s > limit) s = limit;
    l.t[k] = [+s.toFixed(3), +e.toFixed(3)];
  }
  l.start = l.t[0][0];
  l.end = Math.max(l.t[l.t.length - 1][1], l.start + 0.2);
}

// 字幕時間軸：歌詞卡在人聲進來之前 0.25 秒就上，收尾留 0.35 秒，但不越過下一句。
const srtCues = fillLines.map((l, i) => {
  const next = fillLines[i + 1];
  const start = Math.max(0, +(l.start - 0.25).toFixed(3));
  const hardEnd = next ? next.start - 0.05 : l.end + 1.0;
  const end = +Math.min(hardEnd, l.end + 0.35).toFixed(3);
  return {jp: l.jp, zh: l.zh, start, end};
});
function ts(t) {
  const ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000 % 60), s = Math.floor(ms / 1000 % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
}

fs.writeFileSync(path.join(REF, 'timings-ja.json'), JSON.stringify(timings, null, 1) + '\n');
fs.writeFileSync(path.join(REF, 'fill-ja.json'), JSON.stringify({
  song: '世界に一つだけの花',
  note: '逐字填色時間軸：[開始, 唱完]。whisper-cli large-v3-turbo 的 token 時間戳對到 lyrics-ja.txt，再對齊 pv.js 的斷詞。',
  lines: fillLines,
}, null, 1) + '\n');
fs.writeFileSync(SRT, srtCues.map((c, i) =>
  `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.jp}\n${c.zh}\n`).join('\n'));

console.log(`${fillLines.length} 句 → ${path.relative(ROOT, SRT)}`);
for (const c of srtCues) {
  console.log(`${String(srtCues.indexOf(c) + 1).padStart(3)} ${c.start.toFixed(2).padStart(7)}-${c.end.toFixed(2).padStart(7)}  ${c.jp.slice(0, 24)}`);
}
if (missing) console.log(`有 ${missing} 行完全對不上 ASR`);
