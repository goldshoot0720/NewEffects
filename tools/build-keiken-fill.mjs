#!/usr/bin/env node
// 経験値上昇中☆（藤都子 cover）：用 ASR 的逐字時間產生 PV 卡拉OK 的逐字填色時間軸。
//
// 輸入：
//   subtitles/keiken-shojo.srt           這首歌的字幕（句數、句子文字、每句的時間窗）
//   .zwork/keiken/asr-prompt.json        faster-whisper 的逐字時間戳（帶歌詞提示）
// 輸出：
//   assets/ref/yumemita/keiken-shojo.json 每句 start/end 與逐字 [起,訖]
//
// 用法：node tools/build-keiken-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRT = path.join(root, 'subtitles', 'keiken-shojo.srt');
// 句框（每句的時間窗）：先人工核對過的逐句時間，填色與字幕都由它推導。
const CUES = path.join(root, '.zwork/keiken/times-final.json');
// whisper.cpp 的逐字時間戳（-dtw）比 faster-whisper 的詞級時間戳可靠；
// 純白與帶歌詞提示兩份各跑一次，逐句擇優。
const ASR_FILES = [
  path.join(root, '.zwork/keiken/asr-cli.json'),
  path.join(root, '.zwork/keiken/asr-cli-prompt.json'),
];
const OUT = path.join(root, 'assets/ref/yumemita/keiken-shojo.json');
const WIN = 2.0;          // 每句對齊時往前往後多看幾秒
const WIDE = 5.0;         // 窄視窗對不到時，再放大到這個範圍
const TRUST = 0.7;        // ASR 起唱與字幕窗差超過這個秒數，就把整句平移到字幕窗
const hit_count = s => s.filter(v => v != null).length;

// 與 pv.js 的 attachFill 同一套規則：空格與標點符號不唱，逐字時間裡沒有它們。
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
function tokenize(text){
  const out = []; let bk = false;
  const re = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|[A-Za-z0-9'’!?！？\-_~]+|./gsu;
  for(const m of text.matchAll(re)){
    const c = m[0];
    if(m[1]){ out.push({t: m[1], ruby: m[2], bk, w: m[1].length + .3}); continue; }
    if('［《[(（'.includes(c)){ bk = true; continue; }
    if('］》])）'.includes(c)){ bk = false; continue; }
    if(/^\s$/u.test(c)) out.push({t: ' ', sp: true, bk, w: .5});
    else if(/^[A-Za-z0-9]/.test(c)) out.push({t: c, latin: true, bk, w: Math.max(1, c.length*.45)});
    else out.push({t: c, bk, w: 1});
  }
  return out;
}

const norm = c => {
  c = c.normalize('NFKC');
  if(c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};
const SKIP = /[\s\p{P}\p{S}]/u;
function normChars(text){
  const out = [];
  for(const c of text){ const n = norm(c); if(!SKIP.test(n)) out.push(n); }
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

const cues = JSON.parse(fs.readFileSync(CUES, 'utf8')).map((c, i) => ({
  start: c.start, end: c.end, jp: c.jp, index: i,
}));
// 人工指定的逐字時間：英文口號、拉丁字串（MINAMIKE）與「Hi!」之類，
// ASR 在這些地方只聽得到「はい」或羅馬字，自動對不上，改用人工量測的時間。
// 每個元素是 [字數, 起, 訖]，字數相加要等於這句要填的字數。
const HAND = {
  1:  [[1, 0.00, 0.50], [1, 0.50, 1.00], [1, 1.00, 1.50], [1, 1.50, 2.00], [1, 2.00, 2.79],
       [1, 3.57, 5.16], [1, 5.16, 5.95], [1, 5.95, 6.74], [1, 6.74, 6.94], [1, 6.94, 7.14],
       [1, 7.14, 7.34], [1, 7.34, 7.53], [1, 7.53, 7.94], [1, 7.94, 8.34], [1, 8.34, 8.74],
       [1, 8.74, 9.15], [1, 9.15, 9.55], [1, 9.55, 10.00], [1, 10.00, 10.06]],
  3:  [[8, 15.80, 17.45], [6, 17.45, 19.00]],
  4:  [[8, 19.00, 20.54], [6, 20.54, 21.90]],
  5:  [[2, 21.88, 22.16], [2, 22.58, 22.86], [2, 23.28, 23.56], [2, 23.98, 24.26], [2, 24.68, 25.08]],
  7:  [[9, 32.00, 35.93], [5, 36.17, 38.00], [8, 38.00, 38.25]],
  10: [[11, 46.16, 49.85], [6, 49.85, 51.00], [8, 51.00, 51.25]],
  12: [[10, 53.99, 57.02], [5, 57.02, 57.25]],
  17: [[8, 75.12, 77.00], [6, 77.00, 78.24]],
  18: [[8, 78.24, 79.78], [6, 79.78, 81.38]],
  19: [[2, 81.38, 82.02], [2, 82.02, 82.66], [2, 82.66, 83.30], [2, 83.30, 83.94], [2, 83.94, 85.60]],
  20: [[1, 86.82, 87.21], [1, 87.21, 87.61], [1, 87.61, 88.00], [1, 88.00, 88.82], [1, 88.82, 89.22],
       [1, 89.22, 89.66], [1, 89.66, 89.91], [1, 89.91, 90.16], [1, 90.16, 90.41], [1, 90.41, 90.66],
       [1, 90.66, 91.41], [1, 91.41, 91.66], [1, 91.66, 91.91], [1, 91.91, 92.20], [1, 92.20, 92.45],
       [2, 92.45, 92.70]],
  48: [[2, 222.40, 223.00], [2, 223.00, 223.73], [2, 223.73, 224.46], [2, 224.46, 225.20]],
};
// 每一份 ASR 各自展開成「字 → 時間」，逐句擇優。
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

// 在視窗內把這句的歌詞字對到 ASR 的字，回傳每個字的 [起,訖] 或 null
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

// 每份 ASR 都試一次窄視窗與寬視窗，取對上最多字的那個結果。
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
    if(!best || m.hit > best.m.hit || (m.hit === best.m.hit && m.ratio > best.m.ratio)){
      best = {m, wide, src};
    }
  }
  return best;
}

const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {lines: []};
// 人工句依「句子文字」對回現在的 cue（字幕重排後 index 會變，不能只看 i）
const cleanKey = s => s.replace(/[\s\p{P}\p{S}]/gu, '');
const hand = new Map();
for(const l of old.lines.filter(l => l.hand)){
  const k = cleanKey(l.jp);
  const hits = cues.map((c, i) => [c, i]).filter(([c]) => cleanKey(c.jp) === k);
  const exact = hits.find(([c, i]) => Math.abs(c.start - l.start) < 0.6) || hits[0];
  if(exact) hand.set(exact[1], {...l, i: exact[1], jp: exact[0].jp});
  else console.warn('人工句找不到對應字幕：', l.jp);
}
const out = [];
const skipped = [];

cues.forEach((cue, i) => {
  // 這一頁要填的字（與 pv.js 的 attachFill 相同規則：跳過標點符號）
  const chars = [];
  for(const u of tokenize(cue.jp)){
    if(u.sp) continue;
    for(const ch of [...u.t]) if(!SKIP_FILL.test(ch)) chars.push(ch);
  }
  if(!chars.length) return;

  // 人工指定的時間（英文口號、拉丁字串）
  const spec = HAND[i + 1];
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
  if(hand.has(i)){ out.push(hand.get(i)); return; }

  // 先用窄視窗（信得過的就用絕對時間），對不到再放大視窗並整句平移
  const best = bestMatch(chars, cue);
  if(!best){ skipped.push({i, jp: cue.jp, why: '對不到 ASR'}); return; }
  const {m, wide} = best;
  if(m.ratio < 0.4){ skipped.push({i, jp: cue.jp, why: '對不到 ASR'}); return; }
  const {s, e} = m;
  if(hit_count(s) === 0){ skipped.push({i, jp: cue.jp, why: '沒有對上的字'}); return; }
  // 放寬視窗抓到的若差太多，代表抓到的是鄰句：不要用。
  const off = Math.abs(Math.min(...s.filter(v => v != null)) - cue.start);
  if(wide && off > (m.ratio >= 0.8 ? 4.5 : 2.0)){ skipped.push({i, jp: cue.jp, why: '抓到鄰句'}); return; }

  // 沒對上的字：在前後兩個對上的字之間平均分配。
  // 句首沒對上的字往前借時間，但不能早於 0；句尾沒對上的字多半是沒人唱的應答聲，
  // 就在這句最後一個對上的字之後一次點亮，不要拖到下一句去。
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
  // 單調、最短 60ms
  for(let k = 0; k < chars.length; k++){
    if(k) s[k] = Math.max(s[k], e[k - 1]);
    e[k] = Math.max(e[k], s[k] + 0.06);
  }

  // ASR 與字幕窗差太多時整句平移到字幕窗，維持字幕與填色一致
  // ASR 的時間就是唱歌的時間，不用再往字幕窗平移（平移會讓填色早於人聲）。
  let end = e[e.length - 1];
  if(end - s[0] < 0.4){ skipped.push({i, jp: cue.jp, why: '時間太短'}); return; }
  // 句中若有一段超過 1.2 秒的空白，通常是對錯了段落，寧可退回估算。
  let maxGap = 0;
  for(let k = 1; k < chars.length; k++) maxGap = Math.max(maxGap, s[k] - e[k - 1]);
  if(maxGap > 1.8){ skipped.push({i, jp: cue.jp, why: '句中空白過長'}); return; }
  // 前面幾個字若全擠在句首一小段、最後一個字才拖長，代表對歪了。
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
// 對錯的段落常常是多對到一句，所以這裡以句框為準把多出來的部分收回來。
let prevEnd = 0;
for(const line of out){
  const i = line.i;
  const cue = cues[i];
  const next = cues[i+1];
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
  // 單調
  for(let k = 1; k < t.length; k++) if(t[k][0] < t[k-1][1]) t[k][0] = t[k-1][1];
  line.start = +t[0][0].toFixed(3);
  line.end = +t[t.length - 1][1].toFixed(3);
  line.t = t.map(([s, e]) => [+s.toFixed(3), +e.toFixed(3)]);
  prevEnd = line.end;
}

// 句框（下一輪對齊用）也跟著更新
if(out.length === cues.length){
  fs.writeFileSync(CUES, JSON.stringify(out.map((l, i) => ({
    i, jp: l.jp, start: l.start, end: l.end,
  })), null, 1) + '\n');
}
const doc = {
  song: '経験値上昇中☆',
  note: '逐字填色時間軸：以 ASR 逐字時間對齊每一句（tools/build-keiken-fill.mjs）。'
      + 'hand:true 的句子是人工逐句核對過的，重建時不會被覆蓋。',
  lines: out,
};
fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + '\n');
console.log(`寫入 ${path.relative(root, OUT)}：${out.length} 句（人工 ${hand.size} 句、自動 ${out.length - hand.size} 句）`);
if(skipped.length){
  console.log('跳過的句子：');
  for(const s of skipped) console.log(`  ${s.i + 1} ${s.why}  ${s.jp}`);
}
