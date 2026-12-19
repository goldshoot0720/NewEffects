#!/usr/bin/env node
// 「-Star Divine- フィナーレ」：把 whisper 的逐字時間戳對到官方歌詞，
// 產生 PV 卡拉OK 的逐字填色時間軸與日中雙語字幕。
//
// 輸入：
//   .zwork/stardivine/cli.json      whisper-cli 各窗的原始輸出（tools/probe-stardivine.mjs）
//   .zwork/stardivine/lyrics-ja.txt  官方日文歌詞（36 行）
//   .zwork/stardivine/lyrics-zh.txt  繁體中文翻譯
// 輸出：
//   assets/ref/revue/star-divine.json   每句 start/end 與逐字 [起,訖]
//   subtitles/star-divine.srt           日中雙語字幕
//
// 做法：
//   1. 每窗的 token 依「窗內提示詞的歌詞」做一次 Levenshtein 對齊，
//      先把 token 分回各自的句子（哪一窗把哪一句唱得最齊，就用那一窗的時間）。
//   2. 36 句依序串成整首的 ASR 字串，再跟歌詞逐字對齊一次，
//      對上的字沿用 ASR 時間，沒對上的字用前後的字內插。
//   3. 填色時間只記「唱出來的字」：空白、標點與符號不記時間（與 pv.js 的 SKIP_FILL 一致）。
//
// 用法：node tools/build-stardivine-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, '.zwork/stardivine');
const CLI = path.join(WORK, 'cli.json');
const JA = path.join(WORK, 'lyrics-ja.txt');
const ZH = path.join(WORK, 'lyrics-zh.txt');
const OUT = path.join(ROOT, 'assets/ref/revue/star-divine.json');
const SRT = path.join(ROOT, 'subtitles/star-divine-finale.srt');

const LEAD = 0.20;   // 人聲進來前先把歌詞卡放上
const TAIL = 0.45;   // 唱完再多留一點，尾巴才不會被切掉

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

// ---- 歌詞 ------------------------------------------------------------------
const lines = fs.readFileSync(JA, 'utf8').split(/\r?\n/).filter(l => l.trim());
const zhLines = fs.readFileSync(ZH, 'utf8').split(/\r?\n/).filter(l => l.trim());
if(lines.length !== zhLines.length) throw Error(`歌詞與翻譯句數不同：${lines.length} / ${zhLines.length}`);

// ---- 每窗的 token ----------------------------------------------------------
const windows = JSON.parse(fs.readFileSync(CLI, 'utf8'));
const winTokens = windows.map(w => {
  const toks = [];
  for(const seg of w.raw.transcription || []){
    for(const t of seg.tokens || []){
      const text = (t.text || '').trim();
      if(!text || text.startsWith('_') || text.startsWith('[')) continue;
      const o = t.offsets || {};
      const s = +(w.from + (o.from || 0) / 1000).toFixed(3);
      const e = +(w.from + (o.to || 0) / 1000).toFixed(3);
      toks.push({text, s, e});
    }
  }
  // 幻聽時模型會把同一段重複好幾遍（同樣的字、同樣的時間），只留第一遍
  const out = [];
  for(const t of toks){
    if(out.length){
      const prev = out[out.length - 1];
      if(prev.text === t.text && Math.abs(prev.s - t.s) < 0.25) continue;
    }
    out.push(t);
  }
  // 整段零長度的重複（模型在窗尾把剛才那句又唱一次）整組拿掉
  const clean = [];
  let g = [];
  const flush = () => {
    if(g.length >= 2 && g.every(t => t.e - t.s < 0.01)) return;   // 零長度重複
    clean.push(...g);
    g = [];
  };
  for(const t of out){
    if(g.length && Math.abs(g[0].s - t.s) < 0.02){ g.push(t); continue; }
    flush();
    g = [t];
  }
  flush();
  return {from: w.from, to: w.to, lines: w.lines, toks: clean};
});

// ---- 把 token 分回各自的句子 ------------------------------------------------
function alignChars(a, b){
  // a、b 都是字串；回傳 b 的每個字對到 a 的哪個字（-1 代表沒對上）
  const n = a.length, m = b.length;
  let prev = new Int32Array(m + 1);
  for(let j = 0; j <= m; j++) prev[j] = j;
  const back = [];
  for(let i = 1; i <= n; i++){
    const cur = new Int32Array(m + 1);
    cur[0] = i;
    const row = new Uint8Array(m + 1);
    for(let j = 1; j <= m; j++){
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = prev[j - 1] + cost, mv = 0;
      if(prev[j] + 1 < best){ best = prev[j] + 1; mv = 1; }
      if(cur[j - 1] + 1 < best){ best = cur[j - 1] + 1; mv = 2; }
      cur[j] = best; row[j] = mv;
    }
    back.push(row);
    prev = cur;
  }
  const map = new Int32Array(m).fill(-1);
  let i = n, j = m;
  while(i > 0 && j > 0){
    const mv = back[i - 1][j];
    if(mv === 0){ map[j - 1] = i - 1; i--; j--; }
    else if(mv === 1) i--;
    else j--;
  }
  return map;
}

// 把對到的字往前挪：同一段話常常出現兩次（例如模型在窗尾重唱），
// 對齊時要挑最早的那一次，後面那句才不會被帶到錯的位置。
function shiftEarlier(a, b, map){
  const out = new Int32Array(map.length).fill(-1);
  let prev = -1;
  for(let j = 0; j < b.length; j++){
    const ai = map[j];
    if(ai < 0) continue;
    let best = ai;
    for(let p = prev + 1; p < ai; p++){
      if(a[p] === b[j]){ best = p; break; }
    }
    out[j] = best;
    prev = best;
  }
  return out;
}

// 每句的候選：[{from, to, hits, chars:[{c, s, e}]}]
const candidates = lines.map(() => []);
for(const w of winTokens){
  // 窗內提示詞的歌詞字串（含分隔標記，用來分句）
  const lyricChars = [];
  const lineOf = [];
  w.lines.forEach((ln, k) => {
    if(k) { lyricChars.push('\u0000'); lineOf.push(-1); }
    for(const c of sungChars(lines[ln - 1])){ lyricChars.push(normChar(c)); lineOf.push(ln - 1); }
  });
  // ASR 字串：每個 token 的字，平均分在 token 的時間內
  const asrChars = [];
  const tokOf = [];
  w.toks.forEach((t, ti) => {
    const chars = [...t.text.normalize('NFKC')].filter(c => !SKIP.test(c));
    if(!chars.length) return;
    const span = Math.max(0.01, t.e - t.s);
    chars.forEach((c, k) => {
      asrChars.push({c: normChar(c), s: t.s + span * k / chars.length, e: t.s + span * (k + 1) / chars.length});
      tokOf.push(ti);
    });
  });
  const map = shiftEarlier(asrChars.map(c => c.c).join(''), lyricChars.join(''), alignChars(asrChars.map(c => c.c).join(''), lyricChars.join('')));
  // 依對到的字，把 token 收給各自的句子
  const perLine = new Map();
  map.forEach((ai, bi) => {
    if(ai < 0) return;
    const ln = lineOf[bi];
    if(ln < 0) return;
    if(!perLine.has(ln)) perLine.set(ln, {hits: 0, chars: []});
    const bucket = perLine.get(ln);
    bucket.hits++;
    const ac = asrChars[ai];
    bucket.chars.push({c: ac.c, s: ac.s, e: ac.e});
  });
  for(const [ln, bucket] of perLine){
    candidates[ln].push({from: w.from, to: w.to, hits: bucket.hits, chars: bucket.chars});
  }
}

// ---- 挑每一句最好的那個窗 --------------------------------------------------
const chosen = lines.map((line, li) => {
  const cands = candidates[li];
  if(!cands.length) throw Error(`第 ${li + 1} 句沒有任何窗的時間：${line}`);
  cands.sort((a, b) => b.hits - a.hits || a.from - b.from);
  return cands[0];
});
for(let i = 0; i < chosen.length; i++){
  const c = chosen[i];
  const s = c.chars.length ? c.chars[0].s : 0;
  const e = c.chars.length ? c.chars[c.chars.length - 1].e : 0;
  console.log(`${String(i + 1).padStart(3)} ${s.toFixed(2).padStart(7)} ${e.toFixed(2).padStart(7)}  hits=${String(c.hits).padStart(3)}  win=${c.from}-${c.to}  ${lines[i]}`);
}

// ---- 整首的 ASR 字串（依句子順序）與歌詞逐字對齊 ---------------------------
const asrStream = [];
for(const c of chosen) for(const ch of c.chars) asrStream.push(ch);
const lyricChars = [];
lines.forEach((line, li) => {
  for(const c of sungChars(line)) lyricChars.push({c: normChar(c), li});
});
const m = lyricChars.length;
const asrStr = asrStream.map(c => c.c).join('');
const lyricStr = lyricChars.map(x => x.c).join('');
const map = shiftEarlier(asrStr, lyricStr, alignChars(asrStr, lyricStr));
const times = new Array(m).fill(null);
map.forEach((ai, bi) => { if(ai >= 0) times[bi] = asrStream[ai]; });

// ---- 每句的逐字時間 ---------------------------------------------------------
const out = [];
let hits = 0;
let prevLineEnd = 0;
for(let li = 0; li < lines.length; li++){
  const idx = lyricChars.map((c, k) => c.li === li ? k : -1).filter(k => k >= 0);
  const chars = idx.map(k => lyricChars[k].c);
  const known = idx.map((k, n) => times[k] ? {k, n, s: times[k].s, e: times[k].e} : null).filter(Boolean);
  hits += known.length;
  if(!known.length){
    console.warn(`第 ${li + 1} 句沒有對到 ASR：${lines[li]}`);
    out.push({i: li, jp: lines[li], start: 0, end: 0, t: []});
    continue;
  }
  const t = [];
  for(let n = 0; n < chars.length; n++){
    const before = [...known].reverse().find(x => x.n < n);
    const after = known.find(x => x.n > n);
    let s, e;
    if(before && after){
      const r = (n - before.n) / (after.n - before.n);
      s = before.s + (after.s - before.s) * r;
      e = before.e + (after.e - before.e) * r;
    } else if(before){
      const step = (before.e - before.s) / Math.max(1, chars.length - before.n);
      s = e = before.e + step * (n - before.n);
    } else {
      const step = (after.e - after.s) / Math.max(1, after.n + 1);
      s = e = after.s - step * (after.n - n + 1);
    }
    t.push([s, Math.max(s + 0.04, e)]);
  }
  // 單調遞增，前一個字唱完才輪到下一個字（跨句也要接得上）
  for(let k = 1; k < t.length; k++) if(t[k][0] < t[k - 1][1]) t[k][0] = t[k - 1][1];
  if(out.length && t[0][0] < prevLineEnd) t[0][0] = prevLineEnd;
  for(let k = 1; k < t.length; k++) if(t[k][0] < t[k - 1][1]) t[k][0] = t[k - 1][1];
  prevLineEnd = t[t.length - 1][1];
  out.push({
    i: li, jp: lines[li],
    start: +t[0][0].toFixed(3), end: +t[t.length - 1][1].toFixed(3),
    t: t.map(([s, e]) => [+s.toFixed(3), +e.toFixed(3)]),
  });
}

// ---- 字幕與填色 JSON --------------------------------------------------------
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
  song: '-Star Divine- フィナーレ',
  note: '逐字填色時間軸：以 whisper.cpp large-v3-turbo 切窗（每窗帶該段歌詞提示詞）的逐字時間，'
      + '把官方歌詞逐字對齊到音訊（tools/build-stardivine-fill.mjs）。',
  lines: out,
};
fs.mkdirSync(path.dirname(OUT), {recursive: true});
fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + '\n');

console.log(`寫入 ${path.relative(ROOT, OUT)}：${out.length} 句，對上 ${hits} 字（${Math.round(hits / m * 100)}%）`);
console.log(`寫入 ${path.relative(ROOT, SRT)}：${blocks.length} 段`);
