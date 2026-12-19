#!/usr/bin/env node
// 浪漫飛行：用 whisper.cpp 的逐字時間產生 PV 卡拉OK 的逐字填色時間軸。
//
// 輸入：
//   subtitles/romantic-flight.srt          這首歌的字幕（句數、句子文字、每句的時間窗）
//   assets/ref/romantic/asr-plain-dtw.json  純白 ASR 的逐字時間戳
//   assets/ref/romantic/asr-prompt-dtw.json 帶歌詞提示的 ASR 逐字時間戳
// 輸出：
//   assets/ref/romantic/romantic-flight.json 每句 start/end 與逐字 [起,訖]
//
// 用法：node tools/build-romantic-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRT = path.join(ROOT, 'subtitles', 'romantic-flight.srt');
const ASR_FILES = [
  path.join(ROOT, 'assets/ref/romantic/asr-plain-dtw.json'),
  path.join(ROOT, 'assets/ref/romantic/asr-prompt-dtw.json'),
];
const OUT = path.join(ROOT, 'assets/ref/romantic/romantic-flight.json');
const WIN = 2.0;          // 每句對齊時往前往後多看幾秒
const WIDE = 5.0;         // 窄視窗對不到時，再放大到這個範圍
const hit_count = s => s.filter(v => v != null).length;

// 與 pv.js 的 attachFill 同一套規則：空格與標點符號不唱，逐字時間裡沒有它們。
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
const norm = c => {
  c = c.normalize('NFKC');
  if(c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};
function fillChars(text){
  const out = [];
  for(const ch of String(text).normalize('NFKC')) if(!SKIP_FILL.test(ch)) out.push(ch);
  return out;
}
function normChars(text){
  const out = [];
  for(const ch of String(text)){
    const n = norm(ch);
    if(!SKIP_FILL.test(n)) out.push(n);
  }
  return out;
}

function parseSrt(p){
  const cues = [];
  for(const block of fs.readFileSync(p, 'utf8').replace(/\r/g, '').split(/\n\s*\n/)){
    const ls = block.split('\n').filter(x => x.trim());
    if(ls.length < 2 || !ls[1].includes('-->')) continue;
    const m = ls[1].match(/(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/);
    if(!m) continue;
    const t = m.slice(1).map(Number);
    cues.push({
      start: t[0]*3600 + t[1]*60 + t[2] + t[3]/1000,
      end: t[4]*3600 + t[5]*60 + t[6] + t[7]/1000,
      jp: ls[2],
    });
  }
  return cues;
}

// Levenshtein 對齊：回傳 [歌詞索引, ASR 索引] 的配對
function align(lyric, asr){
  const n = asr.length, m = lyric.length;
  const INF = 1e9;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = [];
  for(let i = 1; i <= n; i++){
    const cur = new Array(m + 1).fill(0); cur[0] = i;
    const row = new Uint8Array(m + 1);
    for(let j = 1; j <= m; j++){
      const cost = asr[i - 1] === lyric[j - 1] ? 0 : 1;
      let best = prev[j - 1] + cost, step = 0;
      if(prev[j] + 1 < best){ best = prev[j] + 1; step = 1; }
      if(cur[j - 1] + 1 < best){ best = cur[j - 1] + 1; step = 2; }
      cur[j] = best; row[j] = step;
    }
    back.push(row); prev = cur;
  }
  let i = n, j = m;
  const pairs = [];
  while(i > 0 && j > 0){
    const step = back[i - 1][j];
    if(step === 0){
      if(asr[i - 1] === lyric[j - 1]) pairs.push([j - 1, i - 1]);
      i--; j--;
    } else if(step === 1) i--;
    else j--;
  }
  return pairs.reverse();
}

// 每一份 ASR 各自展開成「字 → 時間」
const SOURCES = ASR_FILES.map(file => {
  const segs = JSON.parse(fs.readFileSync(file, 'utf8'));
  const asrChar = [], asrS = [], asrE = [];
  for(const s of segs){
    for(const w of s.words || []){
      const cs = normChars(w.w);
      const span = Math.max(1e-3, w.e - w.s);
      cs.forEach((c, k) => {
        asrChar.push(c);
        asrS.push(w.s + span*k/cs.length);
        asrE.push(w.s + span*(k + 1)/cs.length);
      });
    }
  }
  return {file, asrChar, asrS, asrE};
});

function matchLine(chars, lo, hi, src){
  const {asrChar, asrS, asrE} = src;
  const idx = [];
  for(let k = 0; k < asrChar.length; k++) if(asrS[k] >= lo && asrS[k] <= hi) idx.push(k);
  if(!idx.length) return null;
  const s = new Array(chars.length).fill(null), e = new Array(chars.length).fill(null);
  let hit = 0;
  for(const [lj, ai] of align(chars.map(norm), idx.map(k => asrChar[k]))){
    if(asrChar[idx[ai]] !== norm(chars[lj]) || s[lj] != null) continue;
    s[lj] = asrS[idx[ai]]; e[lj] = asrE[idx[ai]]; hit++;
  }
  return {s, e, hit, ratio: hit/chars.length};
}

function bestMatch(chars, cue){
  let best = null;
  for(const src of SOURCES){
    let m = matchLine(chars, cue.start - WIN, cue.end + WIN, src);
    let wide = false;
    if(!m || m.ratio < 0.5){
      const m2 = matchLine(chars, cue.start - WIDE, cue.end + WIDE, src);
      if(m2 && (!m || m2.ratio > m.ratio)) { m = m2; wide = true; }
    }
    if(!m) continue;
    if(!best || m.hit > best.m.hit || (m.hit === best.m.hit && m.ratio > best.m.ratio)) best = {m, wide, src};
  }
  return best;
}

const cues = parseSrt(SRT);
const out = [];
const skipped = [];

// ASR 的 DTW 對齊會把每段的第一個字拉到前一段的尾巴，這兩句用人工量測的時間：
//   第 13 句（そこから…）：和聲段到 73.9，間奏到 79.7，人聲 79.7 才進來。
//   第 22 句（忘れないで…）：138.3–161.9 是間奏，人聲 161.9 才進來。
// 每個元素是 [字數, 起, 訖]，字數相加要等於這句要填的字數。
const HAND = {
  12: [[11, 79.70, 83.00], [10, 83.00, 86.26]],
  21: [[5, 161.90, 164.90], [6, 164.90, 167.20]],
};

cues.forEach((cue, i) => {
  const chars = fillChars(cue.jp);
  if(!chars.length) return;

  // 人工指定的時間（ASR 對不準的兩句）
  const spec = HAND[i];
  if(spec){
    const t = [];
    for(const [n, gs, ge] of spec){
      for(let q = 0; q < n; q++) t.push([gs + (ge - gs)*q/n, gs + (ge - gs)*(q + 1)/n]);
    }
    if(t.length !== chars.length) throw new Error(`人工時間字數不對：第 ${i + 1} 句 ${t.length} vs ${chars.length}`);
    out.push({
      i, jp: cue.jp, start: +t[0][0].toFixed(3), end: +t[t.length - 1][1].toFixed(3), hand: true,
      t: t.map(([s, e]) => [+s.toFixed(3), +e.toFixed(3)]),
    });
    return;
  }

  // 「Wow Wow Wow」和聲段：ASR 對不上這段和聲（純人聲喊聲），改用平均分配。
  if(/^Wow\b/.test(cue.jp)){
    const words = cue.jp.trim().split(/\s+/).length;
    const per = (cue.end - cue.start) / words;
    const t = [];
    for(let w = 0; w < words; w++){
      const s = cue.start + per*w, e = s + per;
      for(let k = 0; k < 3; k++) t.push([s + (e - s)*k/3, s + (e - s)*(k + 1)/3]);
    }
    out.push({
      i, jp: cue.jp, start: +cue.start.toFixed(3), end: +cue.end.toFixed(3), hand: true,
      t: t.map(([s, e]) => [+s.toFixed(3), +e.toFixed(3)]),
    });
    return;
  }

  const best = bestMatch(chars, cue);
  if(!best){ skipped.push({i, jp: cue.jp, why: '對不到 ASR'}); return; }
  const {m, wide} = best;
  if(m.ratio < 0.4){ skipped.push({i, jp: cue.jp, why: '對不到 ASR'}); return; }
  const {s, e} = m;
  if(hit_count(s) === 0){ skipped.push({i, jp: cue.jp, why: '沒有對上的字'}); return; }
  const off = Math.abs(Math.min(...s.filter(v => v != null)) - cue.start);
  if(wide && off > (m.ratio >= 0.8 ? 4.5 : 2.0)){ skipped.push({i, jp: cue.jp, why: '抓到鄰句'}); return; }

  // 沒對上的字：在前後兩個對上的字之間平均分配。
  let k = 0;
  while(k < chars.length){
    if(s[k] != null){ k++; continue; }
    let j = k; while(j < chars.length && s[j] == null) j++;
    const a = k ? e[k - 1] : Math.max(0, (j < chars.length ? s[j] - 0.5*(j - k) : cue.start));
    const b = j < chars.length ? s[j] : a;
    const step = (b - a)/Math.max(1, j - k);
    for(let q = k; q < j; q++){ s[q] = a + step*(q - k); e[q] = a + step*(q - k + 1); }
    k = j;
  }
  for(let k = 0; k < chars.length; k++){
    if(k) s[k] = Math.max(s[k], e[k - 1]);
    e[k] = Math.max(e[k], s[k] + 0.06);
  }
  const end = e[e.length - 1];
  if(end - s[0] < 0.4){ skipped.push({i, jp: cue.jp, why: '時間太短'}); return; }
  let maxGap = 0;
  for(let k = 1; k < chars.length; k++) maxGap = Math.max(maxGap, s[k] - e[k - 1]);
  if(maxGap > 1.8){ skipped.push({i, jp: cue.jp, why: '句中空白過長'}); return; }
  const span = end - s[0];
  if(chars.length > 2 && (e[chars.length - 2] - s[0]) < 0.3*span){ skipped.push({i, jp: cue.jp, why: '尾巴拖太長'}); return; }
  out.push({
    i, jp: cue.jp, start: +s[0].toFixed(3), end: +end.toFixed(3),
    ...(wide ? {wide: true} : {}),
    t: s.map((v, k) => [+v.toFixed(3), +e[k].toFixed(3)]),
  });
});

out.sort((a, b) => a.i - b.i);

// 收斂：每句的填色都要待在自己的句框裡，也不能蓋到下一句。
let prevEnd = 0;
for(const line of out){
  const i = line.i;
  const cue = cues[i];
  const next = cues[i + 1];
  const lo = Math.max(0, Math.min(cue.start - 0.1, prevEnd));
  const hi = Math.min(cue.end + 0.3, next ? next.start - 0.05 : Infinity);
  const t = line.t;
  if(t[0][0] < lo){
    const d = lo - t[0][0];
    for(const pair of t){ pair[0] += d; pair[1] += d; }
  }
  const last = t[t.length - 1][1];
  if(last > hi && hi > lo){
    const base = t[0][0];
    const span = last - base, room = hi - base;
    const scale = room / span;
    for(const pair of t){
      pair[0] = base + (pair[0] - base) * scale;
      pair[1] = base + (pair[1] - base) * scale;
    }
  }
  for(let k = 1; k < t.length; k++) if(t[k][0] < t[k-1][1]) t[k][0] = t[k-1][1];
  line.start = +t[0][0].toFixed(3);
  line.end = +t[t.length - 1][1].toFixed(3);
  line.t = t.map(([s, e]) => [+s.toFixed(3), +e.toFixed(3)]);
  prevEnd = line.end;
}

const doc = {
  song: '浪漫飛行',
  note: '逐字填色時間軸：以 whisper.cpp large-v3-turbo（--dtw base）的純白與帶歌詞提示兩份 ASR 對齊每一句'
      + '（tools/build-romantic-fill.mjs）。hand:true 的句子是「Wow Wow Wow」和聲段，改用平均分配。',
  lines: out,
};
fs.mkdirSync(path.dirname(OUT), {recursive: true});
fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + '\n');
console.log(`寫入 ${path.relative(ROOT, OUT)}：${out.length} 句（人工 ${out.filter(l => l.hand).length} 句、自動 ${out.filter(l => !l.hand).length} 句）`);
if(skipped.length){
  console.log('跳過的句子：');
  for(const s of skipped) console.log(`  ${s.i + 1} ${s.why}  ${s.jp}`);
}
