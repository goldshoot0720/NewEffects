#!/usr/bin/env node
// 星の鼓動（TVアニメ「友達の妹が俺にだけウザい」ED／こはならむ）：
// 把官方歌詞對到音訊，產生 PV 卡拉OK 的逐字填色時間軸與日中雙語字幕。
//
// 輸入：
//   assets/ref/imouza/hoshi-no-kodo-ja.txt     官方日文歌詞（44 行）
//   assets/ref/imouza/hoshi-no-kodo-zh.txt     繁體中文翻譯
//   assets/ref/imouza/asr-hoshi-no-kodo.json   whisper.cpp large-v3-turbo 的逐字時間戳
// 輸出：
//   assets/ref/imouza/hoshi-no-kodo.json       每句 start/end 與逐字 [起,訖]
//   subtitles/hoshi-no-kodo.srt               日中雙語字幕
//
// 做法與 tools/align-lyrics.py 相同：ASR 對唱歌的斷句很零散，所以不採用它的句子，
// 而是把「歌詞的每個字」與「ASR 的每個字」做一次 Levenshtein 對齊，
// 對上的字沿用 ASR 的時間，沒對上的字用前後的字內插。
// 填色時間只記「唱出來的字」：空白、標點與符號不記時間（與 pv.js 的 SKIP_FILL 一致）。
//
// 用法：node tools/build-hoshikodo-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'assets/ref/imouza');
const JA = path.join(REF, 'hoshi-no-kodo-ja.txt');
const ZH = path.join(REF, 'hoshi-no-kodo-zh.txt');
const ASR = path.join(REF, 'asr-hoshi-no-kodo.json');
const OUT = path.join(REF, 'hoshi-no-kodo.json');
const SRT = path.join(ROOT, 'subtitles', 'hoshi-no-kodo.srt');

const LEAD = 0.30;   // 人聲進來前先把歌詞卡放上
const TAIL = 0.28;   // 唱完再多留一點，尾巴才不會被切掉

// 不唱的字符：空白、標點、符號（與 lyric-text.js / pv.js 的 SKIP_FILL 相同）。
const SKIP = /[\s\p{P}\p{S}]/u;
const normChar = c => {
  c = c.normalize('NFKC');
  if(c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};
// lyric-text.js 的 clean()：去掉標點與符號，空白收斂成一個半形空格。
const clean = text => String(text).replace(/[\p{P}\p{S}]/gu, '').replace(/[ \t]+/g, ' ').trim();
const sungChars = line => [...clean(line)].filter(c => !/^\s$/u.test(c));

// ---- ASR 逐字時間表 -------------------------------------------------------
const asr = JSON.parse(fs.readFileSync(ASR, 'utf8'));
const asrChars = [];
for(const chunk of asr.transcription || []){
  for(const tok of chunk.tokens || []){
    if(!tok.text || tok.text.startsWith('[_')) continue;
    const chars = [...tok.text.normalize('NFKC')].filter(c => !SKIP.test(c));
    if(!chars.length) continue;
    const from = (tok.offsets?.from || 0) / 1000;
    const to = Math.max(from, (tok.offsets?.to || 0) / 1000);
    const span = to - from;
    chars.forEach((c, k) => {
      const s = from + span * k / chars.length;
      const e = from + span * (k + 1) / chars.length;
      asrChars.push({c: normChar(c), s, e});
    });
  }
}

// ---- 歌詞逐字 -------------------------------------------------------------
const lines = fs.readFileSync(JA, 'utf8').split(/\r?\n/).filter(l => l.trim());
const zhLines = fs.readFileSync(ZH, 'utf8').split(/\r?\n/).filter(l => l.trim());
if(lines.length !== zhLines.length) throw Error(`歌詞與翻譯句數不同：${lines.length} / ${zhLines.length}`);

const lyricChars = [];
lines.forEach((line, li) => {
  for(const c of sungChars(line)) lyricChars.push({c: normChar(c), li});
});

// ---- Levenshtein 對齊 -----------------------------------------------------
const n = asrChars.length, m = lyricChars.length;
console.log(`ASR ${n} 字 / 歌詞 ${m} 字`);
const INF = 1 << 30;
let prev = new Int32Array(m + 1);
for(let j = 0; j <= m; j++) prev[j] = j;
const back = [];
for(let i = 1; i <= n; i++){
  const cur = new Int32Array(m + 1);
  cur[0] = i;
  const row = new Uint8Array(m + 1);
  const ac = asrChars[i - 1].c;
  for(let j = 1; j <= m; j++){
    const cost = ac === lyricChars[j - 1].c ? 0 : 1;
    let best = prev[j - 1] + cost, mv = 0;
    if(prev[j] + 1 < best){ best = prev[j] + 1; mv = 1; }
    if(cur[j - 1] + 1 < best){ best = cur[j - 1] + 1; mv = 2; }
    cur[j] = best; row[j] = mv;
  }
  back.push(row);
  prev = cur;
}
const times = new Array(m).fill(null);
{
  let i = n, j = m;
  while(i > 0 && j > 0){
    const mv = back[i - 1][j];
    if(mv === 0){ times[j - 1] = asrChars[i - 1]; i--; j--; }
    else if(mv === 1) i--;
    else j--;
  }
}

// ---- 每句的逐字時間（沒對上的字用前後的字內插） ---------------------------
const out = [];
let hits = 0;
for(let li = 0; li < lines.length; li++){
  const idx = lyricChars.map((c, k) => c.li === li ? k : -1).filter(k => k >= 0);
  const chars = idx.map(k => lyricChars[k].c);
  const known = idx.map((k, n2) => times[k] ? {k, n: n2, s: times[k].s, e: times[k].e} : null).filter(Boolean);
  hits += known.length;
  if(!known.length){
    console.warn(`第 ${li + 1} 句沒有對到 ASR：${lines[li]}`);
    out.push({i: li, jp: lines[li], start: 0, end: 0, t: []});
    continue;
  }
  const t = [];
  for(let n2 = 0; n2 < chars.length; n2++){
    const before = [...known].reverse().find(x => x.n < n2);
    const after = known.find(x => x.n > n2);
    let s, e;
    if(before && after){
      const r = (n2 - before.n) / (after.n - before.n);
      s = before.s + (after.s - before.s) * r;
      e = before.e + (after.e - before.e) * r;
    } else if(before){
      const step = (before.e - before.s) / Math.max(1, chars.length - before.n);
      s = e = before.e + step * (n2 - before.n);
    } else {
      const step = (after.e - after.s) / Math.max(1, after.n + 1);
      s = e = after.s - step * (after.n - n2 + 1);
    }
    t.push([s, Math.max(s + 0.04, e)]);
  }
  // 單調遞增，前一個字唱完才輪到下一個字
  for(let k = 1; k < t.length; k++) if(t[k][0] < t[k - 1][1]) t[k][0] = t[k - 1][1];
  out.push({
    i: li, jp: lines[li],
    start: +t[0][0].toFixed(3), end: +t[t.length - 1][1].toFixed(3),
    t: t.map(([s, e]) => [+s.toFixed(3), +e.toFixed(3)]),
  });
}

// ---- 字幕與填色 JSON ------------------------------------------------------
const stamp = s => {
  const h = Math.floor(s / 3600), mnt = Math.floor(s / 60) % 60, sec = Math.floor(s) % 60;
  const ms = Math.round((s - Math.floor(s)) * 1000);
  const p = (v, n = 2) => String(v).padStart(n, '0');
  return `${p(h)}:${p(mnt)}:${p(sec)},${p(ms, 3)}`;
};
const blocks = [];
let prevEnd = 0;
out.forEach((line, i) => {
  if(!line.t.length) return;
  const start = Math.max(prevEnd + 0.02, line.start - LEAD);
  const end = Math.max(start + 0.4, line.end + TAIL);
  prevEnd = end;
  blocks.push(`${i + 1}\n${stamp(start)} --> ${stamp(end)}\n${line.jp}\n${zhLines[i]}\n`);
});
fs.mkdirSync(path.dirname(SRT), {recursive: true});
fs.writeFileSync(SRT, blocks.join('\n'));

const doc = {
  song: '星の鼓動',
  note: '逐字填色時間軸：以 whisper.cpp large-v3-turbo 的逐字時間，把官方歌詞逐字對齊到音訊'
      + '（tools/build-hoshikodo-fill.mjs）。',
  lines: out,
};
fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + '\n');

console.log(`寫入 ${path.relative(ROOT, OUT)}：${out.length} 句，對上 ${hits} 字（${Math.round(hits / m * 100)}%）`);
console.log(`寫入 ${path.relative(ROOT, SRT)}：${blocks.length} 段`);
for(const line of out) console.log(`${String(line.i + 1).padStart(3)} ${line.start.toFixed(2).padStart(7)} ${line.end.toFixed(2).padStart(7)}  ${line.jp}`);
