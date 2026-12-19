#!/usr/bin/env node
// 「Enter」（零 L.E.I／Aランクパーティ 第1期OP）：把各切窗的逐字時間合併成 PV 逐字填色時間軸。
//
// 這首是日英饒舌，整首跑一次時 whisper 會在尾聲陷入「It's not the limit」的迴圈幻聽，
// 副歌也會漏掉 "with you"。因此改成切窗：每窗帶該段歌詞當提示詞重跑
// （tools/probe-enter-windows.mjs），再對每一句挑命中最高的窗，
// 用那一窗的時間，最後把整首歌的句子串起來。
//
// 輸入：
//   .zwork/enter/windows.json   每個窗的 from/to 與對應的歌詞行範圍
//   .zwork/enter/win-*.json     各窗的 token（[{w,s,e}]）
//   .zwork/enter/lyrics-ja.txt  日文歌詞
//   .zwork/enter/lyrics-zh.txt  繁體中文翻譯
// 輸出：
//   .zwork/enter/fill.json      每句 start/end 與逐字 [起,訖]
//   .zwork/enter/out.srt        日中雙語字幕
//
// 用法：node tools/build-enter-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, '.zwork/enter');
const LEAD = 0.20;   // 人聲進來前先把歌詞卡放上
const TAIL = 0.45;   // 唱完再多留一點
const DURATION = 180.0;   // 音檔長度：超出這裡的 token 是幻聽（例如「ご視聴ありがとうございました」）

const SKIP = /[\s\p{P}\p{S}]/u;
const normChar = c => {
  c = c.normalize('NFKC');
  if(c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
};
const clean = text => String(text).replace(/[\p{P}\p{S}]/gu, '').replace(/[ \t]+/g, ' ').trim();
const sungChars = line => [...clean(line)].filter(c => !/^\s$/u.test(c));

const lines = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
const zhLines = fs.readFileSync(path.join(WORK, 'lyrics-zh.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
if(lines.length !== zhLines.length) throw Error(`歌詞與翻譯句數不同：${lines.length} / ${zhLines.length}`);

const manifest = JSON.parse(fs.readFileSync(path.join(WORK, 'windows.json'), 'utf8'));

// ---- 每窗的 token 收成單字 ---------------------------------------------------
const windows = manifest.map(w => {
  const file = path.join(WORK, w.file);
  if(!fs.existsSync(file)) throw Error(`缺少視窗結果：${w.file}`);
  const tokens = JSON.parse(fs.readFileSync(file, 'utf8'));
  const chars = [];
  for(const t of tokens){
    if(t.s >= DURATION - 0.05) continue;   // 幻聽：時間已經超出音檔
    const list = [...String(t.w).normalize('NFKC')].filter(c => !SKIP.test(c));
    if(!list.length) continue;
    const span = Math.max(0.01, t.e - t.s);
    list.forEach((c, k) => chars.push({c: normChar(c), s: t.s + span * k / list.length, e: t.s + span * (k + 1) / list.length}));
  }
  return {...w, chars};
});

// ---- 對齊：回傳 b 的每個字對到 a 的哪個字 -------------------------------------
function alignChars(a, b){
  const n = a.length, m = b.length;
  let prev = new Int32Array(m + 1);
  for(let j = 0; j <= m; j++) prev[j] = j;
  const back = [];
  for(let i = 1; i <= n; i++){
    const cur = new Int32Array(m + 1);
    cur[0] = i;
    const row = new Uint8Array(m + 1);
    for(let j = 1; j <= m; j++){
      // 不對的字不許配對：代價設得比跳過高，否則 DP 會把「は」配到幻聽的「ご」上
      const cost = a[i - 1] === b[j - 1] ? 0 : 100;
      let best = prev[j - 1] + cost, mv = 0;
      if(prev[j] + 1 < best){ best = prev[j] + 1; mv = 1; }
      if(cur[j - 1] + 1 < best){ best = cur[j - 1] + 1; mv = 2; }
      cur[j] = best; row[j] = mv;
    }
    back.push(row); prev = cur;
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

// ---- 每一句挑命中最高的窗 ---------------------------------------------------
const chosen = lines.map((line, li) => {
  let best = null;
  for(const w of windows){
    if(li + 1 < w.lines[0] || li + 1 > w.lines[1]) continue;
    const lyric = sungChars(line).map(normChar);
    const a = w.chars.map(c => c.c);
    const map = shiftEarlier(a, lyric, alignChars(a, lyric));
    const hits = [...map].filter(x => x >= 0).length;
    if(!best || hits > best.hits) best = {hits, chars: lyric.map((c, k) => {
      const ai = map[k];
      return ai >= 0 ? {...w.chars[ai], c} : null;
    }), win: w};
  }
  return best;
});
for(let i = 0; i < chosen.length; i++){
  const c = chosen[i];
  if(!c) throw Error(`第 ${i + 1} 句沒有對應的視窗：${lines[i]}`);
  const hits = c.chars.filter(x => x).length;
  console.log(`${String(i + 1).padStart(3)} hits=${String(hits).padStart(2)}/${String(c.chars.length).padStart(2)} win=${c.win.from}-${c.win.to}  ${lines[i]}`);
}

// ---- 逐字時間：對上的字用 ASR 時間，沒對上的用前後的字內插 ---------------------
const out = [];
let prevLineEnd = 0;
for(let li = 0; li < lines.length; li++){
  const c = chosen[li];
  const t = [];
  const known = c.chars.map((x, k) => x ? {k, s: x.s, e: x.e} : null).filter(Boolean);
  for(let n = 0; n < c.chars.length; n++){
    const own = c.chars[n];          // 對上的字用自己的時間
    const before = [...known].reverse().find(x => x.k < n);
    const after = known.find(x => x.k > n);
    let s, e;
    if(own){
      s = own.s; e = own.e;
    } else if(before && after){
      const r = (n - before.k) / (after.k - before.k);
      s = before.s + (after.s - before.s) * r;
      e = before.e + (after.e - before.e) * r;
    } else if(before){
      const step = (before.e - before.s) / Math.max(1, c.chars.length - before.k);
      s = e = before.e + step * (n - before.k);
    } else if(after){
      const step = (after.e - after.s) / Math.max(1, after.k + 1);
      s = e = after.s - step * (after.k - n + 1);
    } else {
      s = e = prevLineEnd;
    }
    t.push([s, Math.max(s + 0.04, e)]);
  }
  // 單調遞增：前一個字唱完才輪到下一個字
  for(let k = 0; k < t.length; k++) if(t[k][1] < t[k][0] + 0.05) t[k][1] = t[k][0] + 0.05;
  for(let k = 1; k < t.length; k++) if(t[k][0] < t[k - 1][1]) t[k][0] = t[k - 1][1];
  if(out.length && t[0][0] < prevLineEnd) t[0][0] = prevLineEnd;
  for(let k = 1; k < t.length; k++) if(t[k][0] < t[k - 1][1]) t[k][0] = t[k - 1][1];
  // 整句被壓成同一個時間戳時（例如 whisper 給「There's no limit…」零長度），
  // 攤成短短一段，讓歌詞卡還是有動態。
  if(t.length && t[t.length - 1][1] <= t[0][0]){
    for(let k = 0; k < t.length; k++){ t[k][0] = t[0][0] + 0.05 * k; t[k][1] = t[0][0] + 0.05 * (k + 1); }
  }
  prevLineEnd = t[t.length - 1][1];
  out.push({
    i: li, jp: lines[li],
    start: +t[0][0].toFixed(3), end: +t[t.length - 1][1].toFixed(3),
    t: t.map(([s, e]) => [+s.toFixed(3), +e.toFixed(3)]),
  });
}

// ---- 輸出 ---------------------------------------------------------------------
const stamp = s => {
  const h = Math.floor(s / 3600), mnt = Math.floor(s / 60) % 60, sec = Math.floor(s) % 60;
  const ms = Math.round((s - Math.floor(s)) * 1000);
  const p = (v, n = 2) => String(v).padStart(n, '0');
  return `${p(h)}:${p(mnt)}:${p(sec)},${p(ms, 3)}`;
};
const blocks = [];
let prevEnd = 0;
out.forEach((line, i) => {
  const start = Math.max(prevEnd + 0.02, line.start - LEAD);
  const end = Math.max(start + 0.4, line.end + TAIL);
  prevEnd = end;
  blocks.push(`${i + 1}\n${stamp(start)} --> ${stamp(end)}\n${line.jp}\n${zhLines[i]}\n`);
});
fs.writeFileSync(path.join(WORK, 'out.srt'), blocks.join('\n'));
fs.writeFileSync(path.join(WORK, 'fill.json'), JSON.stringify({
  song: 'Enter',
  note: '逐字填色時間軸：以 whisper.cpp large.v3-turbo 分窗（每窗帶該段歌詞提示詞）的逐字時間，'
      + '每句取命中最高的窗（tools/build-enter-fill.mjs）。',
  lines: out,
}, null, 1) + '\n');
console.log(`寫入 ${out.length} 句 → .zwork/enter/fill.json / out.srt`);
