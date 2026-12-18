#!/usr/bin/env node
// 「すきっちゃん！からチュッ」（フランシュシュ／佐賀県唐津市×ゾンビランドサガ スペシャルコラボソング）
// 的逐字填色時間軸。
//
// 輸入：
//   assets/ref/zls/sukitchan-ja.txt            日文歌詞（一句一行）
//   assets/ref/zls/sukitchan-zh.txt            繁中翻譯（一句一行）
//   .zwork/sukitchan/asr-multi.json            whisper-cli 視窗 token（純白）
//   .zwork/sukitchan/asr-regions.json          whisper-cli 提示詞版 token（副歌區段）
// 輸出：
//   assets/ref/zls/sukitchan-karatsu.json       每句 start/end 與逐字 [起,訖]
//   subtitles/sukitchan-karatsu.srt             中日雙語字幕
//
// 這首歌整首重複同一段副歌，用「逐句視窗比對」會把重複的句子對錯位置；
// 所以改成整首一次 Levenshtein 對齊（歌詞字串對 ASR 字串），重複句自然落在正確的位置上。
//
// 副歌「どこでん がっぱ たのしか どっさい」純白 ASR 聽不到（只會聽成垃圾），
// 因此副歌區段改用帶歌詞提示詞的 ASR（tools/probe-sukitchan-regions.mjs），
// 那一段的白版 token 會被丟掉，避免兩份時間打架。
//
// 用法：node tools/build-sukitchan-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JA = path.join(ROOT, 'assets/ref/zls/sukitchan-ja.txt');
const ZH = path.join(ROOT, 'assets/ref/zls/sukitchan-zh.txt');
const ASR = path.join(ROOT, '.zwork/sukitchan/asr-multi.json');
const REGIONS = path.join(ROOT, '.zwork/sukitchan/asr-regions.json');
const OUT = path.join(ROOT, 'assets/ref/zls/sukitchan-karatsu.json');
const SRT = path.join(ROOT, 'subtitles/sukitchan-karatsu.srt');

// 與 pv.js 同一套規則：空白、標點與符號不唱，逐字時間裡沒有它們。
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
globalThis.window = {};
// eslint-disable-next-line no-eval
eval(fs.readFileSync(path.join(ROOT, 'lyric-text.js'), 'utf8'));
const LyricText = globalThis.window.LyricText;

// pv.js 的斷詞：漢字(かな) 是注音，注音只算漢字本體的字數。
function tokenize(text) {
  const out = [];
  const re = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|[A-Za-z0-9'’!?！？\-_~]+|./gsu;
  for (const m of text.matchAll(re)) {
    const c = m[0];
    if (m[1]) { out.push({t: m[1], ruby: m[2]}); continue; }
    if ('［《[(（'.includes(c)) continue;
    if ('］》])）'.includes(c)) continue;
    out.push({t: c});
  }
  return out;
}
// 這句「唱出來的字」：注音算漢字本體、英文算字母、其餘一字一個。
function fillChars(text) {
  const out = [];
  for (const u of tokenize(LyricText.clean(text))) {
    for (const ch of u.t) if (!SKIP_FILL.test(ch)) out.push(ch);
  }
  return out;
}
const norm = c => {
  c = c.normalize('NFKC');
  if (c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};
const normChars = text => {
  const out = [];
  for (const ch of String(text)) {
    const n = norm(ch);
    if (!SKIP_FILL.test(n)) out.push(n);
  }
  return out;
};

const lines = fs.readFileSync(JA, 'utf8').split(/\r?\n/).filter(l => l.trim());
const zhLines = fs.readFileSync(ZH, 'utf8').split(/\r?\n/).filter(l => l.trim());
if (lines.length !== zhLines.length) throw new Error(`歌詞 ${lines.length} 行、翻譯 ${zhLines.length} 行`);

const perLine = lines.map(l => fillChars(l));

// 純白 ASR：視窗之間有 15 秒重疊，只留第一次出現的 token；歌聲結束後的幻聽不要。
const windows = JSON.parse(fs.readFileSync(ASR, 'utf8'));
const plain = [];
for (const win of windows) {
  for (const w of win.words || []) {
    if (w.s > 209) continue;
    if (plain.some(m => Math.abs(m.s - w.s) < 0.12)) continue;
    plain.push(w);
  }
}
plain.sort((a, b) => a.s - b.s);

// 副歌區段改用提示詞版 ASR：白版那一段丟掉，換成提示詞版（只取要用的區間）。
const REGION_PLAN = [
  {index: 0, from: 0, to: 15.6},      // 開頭 chant ＋ 第一次副歌
  {index: 1, from: 73.4, to: 83.6},   // 中段副歌
  {index: 2, from: 193.9, to: 206.1}, // 最後一次副歌
  {index: 3, from: 206.1, to: 209.0}, // 最後的「チューーッ！」
];
const regions = JSON.parse(fs.readFileSync(REGIONS, 'utf8'));
const stream = plain.filter(w => !REGION_PLAN.some(r => w.s >= r.from && w.s <= r.to));
for (const plan of REGION_PLAN) {
  const probe = regions[plan.index];
  for (const w of probe.words) {
    if (w.s < plan.from || w.s > plan.to) continue;
    stream.push(w);
  }
}
stream.sort((a, b) => a.s - b.s);

function toChars(words) {
  const chars = [], s = [], e = [];
  for (const w of words) {
    const cs = normChars(w.w);
    const span = Math.max(1e-3, w.e - w.s);
    cs.forEach((c, k) => {
      chars.push(c);
      s.push(w.s + span * k / cs.length);
      e.push(w.s + span * (k + 1) / cs.length);
    });
  }
  return {chars, s, e};
}
const asr = toChars(stream);

// 整首一次對齊：回傳每個歌詞字對到的 ASR 字索引
function align(lyric, asrChars) {
  const n = asrChars.length, m = lyric.length;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = [];
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(0);
    cur[0] = i;
    const row = new Uint8Array(m + 1);
    for (let j = 1; j <= m; j++) {
      const cost = asrChars[i - 1] === lyric[j - 1] ? 0 : 1;
      let best = prev[j - 1] + cost, step = 0;
      if (prev[j] + 1 < best) { best = prev[j] + 1; step = 1; }
      if (cur[j - 1] + 1 < best) { best = cur[j - 1] + 1; step = 2; }
      cur[j] = best; row[j] = step;
    }
    back.push(row); prev = cur;
  }
  let i = n, j = m;
  const pairs = [];
  while (i > 0 && j > 0) {
    const step = back[i - 1][j];
    if (step === 0) {
      if (asrChars[i - 1] === lyric[j - 1]) pairs.push([j - 1, i - 1]);
      i--; j--;
    } else if (step === 1) i--;
    else j--;
  }
  return pairs.reverse();
}

const lyricChars = [];
perLine.forEach(chars => { for (const ch of chars) lyricChars.push(norm(ch)); });

const times = new Array(lyricChars.length).fill(null);
for (const [lj, ai] of align(lyricChars, asr.chars)) {
  if (times[lj] == null) times[lj] = asr.s[ai];
}
console.log(`ASR ${asr.chars.length} 字，對上 ${times.filter(t => t != null).length} 個歌詞字`);

// 對不上的字：在前後兩個對上的字之間平均分配
for (let k = 0; k < times.length; k++) {
  if (times[k] != null) continue;
  let j = k;
  while (j < times.length && times[j] == null) j++;
  const a = k ? times[k - 1] : (j < times.length ? times[j] - 0.5 * (j - k) : 0);
  const b = j < times.length ? times[j] : a;
  const step = (b - a) / Math.max(1, j - k);
  for (let q = k; q < j; q++) times[q] = a + step * (q - k);
}
for (let k = 1; k < times.length; k++) if (times[k] < times[k - 1]) times[k] = times[k - 1];

// 切成句子
const out = [];
let offset = 0;
for (let li = 0; li < perLine.length; li++) {
  const chars = perLine[li];
  const slice = times.slice(offset, offset + chars.length);
  offset += chars.length;
  const t = [];
  for (let k = 0; k < chars.length; k++) {
    const s = slice[k];
    const e = k + 1 < slice.length ? slice[k + 1] : s + 0.08;
    t.push([+s.toFixed(3), +Math.max(e, s + 0.06).toFixed(3)]);
  }
  for (let k = 0; k < t.length - 1; k++) t[k][1] = Math.min(t[k][1], t[k + 1][0]);
  out.push({
    i: li,
    jp: lines[li],
    start: +t[0][0].toFixed(3),
    end: +t[t.length - 1][1].toFixed(3),
    t,
  });
}

// 收斂：填色要待在自己的句框裡，也不能蓋到下一句
let prevEnd = 0;
for (const line of out) {
  const lo = Math.max(0, Math.min(line.start - 0.1, prevEnd));
  const hi = line.end + 0.3;
  const t = line.t;
  if (t[0][0] < lo) {
    const d = lo - t[0][0];
    for (const pair of t) { pair[0] += d; pair[1] += d; }
  }
  if (t[t.length - 1][1] > hi && hi > lo) {
    const base = t[0][0];
    const span = t[t.length - 1][1] - base;
    const scale = (hi - base) / span;
    for (const pair of t) {
      pair[0] = base + (pair[0] - base) * scale;
      pair[1] = base + (pair[1] - base) * scale;
    }
  }
  for (let k = 1; k < t.length; k++) if (t[k][0] < t[k - 1][1]) t[k][0] = t[k - 1][1];
  line.start = +t[0][0].toFixed(3);
  line.end = +t[t.length - 1][1].toFixed(3);
  line.t = t.map(([s, e]) => [+s.toFixed(3), +e.toFixed(3)]);
  prevEnd = line.end;
}

const doc = {
  song: 'すきっちゃん！からチュッ',
  note: '逐字填色時間軸：以 whisper.cpp large-v3-turbo（--dtw base）視窗式 ASR 的純白結果為主，'
      + '副歌區段改用帶歌詞提示詞的 ASR（純白聽不到「どこでん がっぱ」的副歌），'
      + '整首一次 Levenshtein 對齊到歌詞（tools/build-sukitchan-fill.mjs）。'
      + '注音（漢字(かな)）只算漢字本體的字數，其餘對不上的字在前後之間平均分配。',
  lines: out,
};
fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + '\n');
console.log(`→ ${path.relative(ROOT, OUT)}：${out.length} 句`);

// 雙語字幕：第一行日文、第二行繁中，時間直接取填色時間軸
const ts = t => {
  const ms = Math.round(Math.max(0, t) * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
const srt = out.map((line, i) =>
  `${i + 1}\n${ts(line.start)} --> ${ts(line.end)}\n${line.jp}\n${zhLines[i]}\n`).join('\n');
fs.writeFileSync(SRT, srt);
console.log(`→ ${path.relative(ROOT, SRT)}：${out.length} 句`);

// 檢查：每句的字數要和 pv.js 的斷詞一致
for (const line of out) {
  const want = fillChars(line.jp).length;
  if (want !== line.t.length) throw new Error(`第 ${line.i + 1} 句字數對不上：${want} vs ${line.t.length}`);
}
console.log('✓ 每句字數與 pv.js 的斷詞一致');
