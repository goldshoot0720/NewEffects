#!/usr/bin/env node
// スターチス（道明寺ここあ）：把 ASR 的逐字時間對到每一句歌詞，產生 PV 卡拉OK填色用的「逐個字」時間軸。
//
// 輸入：
//   assets/ref/riot/statice-lyrics-ja.txt   日文歌詞（官方歌詞表，句次即字幕句次）
//   assets/ref/riot/statice-lyrics-zh.txt   繁中翻譯（每句對一行）
//   assets/ref/riot/statice-asr.json        faster-whisper 的詞級時間戳（整首 + 逐句視窗各跑一次）
// 輸出：
//   assets/ref/riot/statice.json            每句 start/end 與逐字 [起,訖]
//   subtitles/statice.srt                   中日雙語字幕
//
// 為什麼逐句視窗各跑一次 ASR：
//   整首一次轉錄會把長句併成一段、也會漏掉整句（例如開頭兩句）。
//   逐句開視窗並把該句歌詞當提示詞，轉錄才會貼著那一句的字。
//   視窗會前後多包一點，轉錄結果常帶到鄰句的字；對齊時只認「完全相同的字」，
//   多出來的前後雜字會被當成插入而丟掉，不會算進這一句。
//
// 為什麼還要整首那份 ASR：
//   逐句視窗的第一個詞會被拉長到視窗開頭（前面是靜音時尤其明顯），
//   整首轉錄的分段起點則是自然的，用它校正句首那個字比較準。
//   整首漏掉的字（例如「温かい空気が」只認到「温かい」）則由逐句那份補上。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/riot');
const JA = path.join(REF, 'statice-lyrics-ja.txt');
const ZH = path.join(REF, 'statice-lyrics-zh.txt');
const ASR = path.join(REF, 'statice-asr.json');
const OUT = path.join(REF, 'statice.json');
const SRT = path.join(root, 'subtitles', 'statice.srt');
const AUDIO_END = 232.704;      // スターチス - 道明寺ここあ (Official Video).mp3 的長度
const GAP = 0.02;               // 相鄰兩句之間留的縫
const EDGE = 0.28;              // 句首／句尾沒對到字時，用前後的縫補上

// 播放器用的斷詞規則要跟 pv.js 完全一致，否則字數對不上就會填錯位置。
const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'lyric-text.js'), 'utf8'), box);
const LyricText = box.window.LyricText;

const SKIP = /[\s\p{P}\p{S}]/u;
function normChar(c) {
  c = c.normalize('NFKC');
  if(c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
}
// 一句歌詞要填色的字：去掉標點與空白後的每一個字（順序與 pv.js 的 attachFill 一致）。
function glyphsOf(line) {
  const out = [];
  for(const c of LyricText.clean(line)){
    if(SKIP.test(c)) continue;
    out.push(normChar(c));
  }
  return out;
}

// ASR 的詞級時間戳攤平成字級時間：詞內平均分配。
function charsOf(segments) {
  const chars = [];
  for(const seg of segments){
    for(const w of seg.words || []){
      const text = [...w.w].filter(c => !SKIP.test(c));
      if(!text.length) continue;
      const span = Math.max(1e-6, w.e - w.s);
      text.forEach((c, k) => chars.push({
        c: normChar(c),
        s: w.s + span * k / text.length,
        e: w.s + span * (k + 1) / text.length,
      }));
    }
  }
  return chars;
}

// Levenshtein 對齊（完全相同成本 0），回傳 [asrIdx, lyrIdx, 完全相同?]
function align(A, L) {
  const n = A.length, m = L.length, INF = 1 << 30;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = new Uint8Array((n + 1) * (m + 1));
  for(let i = 1; i <= n; i++){
    const cur = new Array(m + 1).fill(INF);
    cur[0] = i;
    for(let j = 1; j <= m; j++){
      const cost = A[i - 1].c === L[j - 1] ? 0 : 1;
      const d = prev[j - 1] + cost, u = prev[j] + 1, l = cur[j - 1] + 1;
      let best = d, mv = 0;
      if(u < best){ best = u; mv = 1; }
      if(l < best){ best = l; mv = 2; }
      cur[j] = best; back[i * (m + 1) + j] = mv;
    }
    prev = cur;
  }
  const pairs = [];
  let i = n, j = m;
  while(i > 0 || j > 0){
    if(i === 0){ j--; continue; }
    if(j === 0){ i--; continue; }
    const mv = back[i * (m + 1) + j];
    if(mv === 0){ pairs.push([i - 1, j - 1, A[i - 1].c === L[j - 1]]); i--; j--; }
    else if(mv === 1) i--;
    else j--;
  }
  pairs.reverse();
  return pairs;
}

const lines = fs.readFileSync(JA, 'utf8').split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
const zhLines = fs.readFileSync(ZH, 'utf8').split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
if(lines.length !== zhLines.length) throw new Error(`歌詞 ${lines.length} 行，翻譯 ${zhLines.length} 行`);
const asr = JSON.parse(fs.readFileSync(ASR, 'utf8'));
if(asr.lines.length !== lines.length) throw new Error(`歌詞 ${lines.length} 行，ASR ${asr.lines.length} 行`);

const lineGlyphs = lines.map(glyphsOf);

// 整首 ASR 一次對齊：字只能往前配，句次不會錯位。
const LYR = [];
lineGlyphs.forEach((g, li) => g.forEach(c => LYR.push({c, line: li})));
const globalChars = charsOf(asr.global);
const globalPairs = align(globalChars, LYR.map(x => x.c));
const offsets = [];
{ let acc = 0; for(const g of lineGlyphs){ offsets.push(acc); acc += g.length; } }
const globalByLine = new Map();
for(const [ai, flat, exact] of globalPairs){
  if(!exact) continue;
  const line = LYR[flat].line;
  if(!globalByLine.has(line)) globalByLine.set(line, []);
  globalByLine.get(line).push({gi: flat - offsets[line], ai});
}

const out = [];
const report = [];

for(let li = 0; li < lines.length; li++){
  const glyphs = lineGlyphs[li];
  const window = asr.lines[li].window;
  const chars = charsOf(asr.lines[li].segments);
  const pairs = align(chars, glyphs);
  const gHits = globalByLine.get(li) || [];
  const pHits = pairs.filter(p => p[2]);
  // 哪一份轉得比較準就用哪一份：認到的字多的那份當主力，另一份補漏掉的字。
  // 平手時用整首那份，它的分段起點是自然的。
  const useGlobal = gHits.length >= pHits.length;
  const main = useGlobal
    ? gHits.map(h => ({gi: h.gi, s: globalChars[h.ai].s, e: globalChars[h.ai].e}))
    : pHits.map(([ai, gi]) => ({gi, s: chars[ai].s, e: chars[ai].e}));
  const times = new Array(glyphs.length).fill(null);
  for(const h of main) times[h.gi] = {s: h.s, e: h.e};
  // 主力那份漏掉的字，用另一份補上。
  const other = useGlobal
    ? pHits.map(([ai, gi]) => ({gi, s: chars[ai].s, e: chars[ai].e}))
    : gHits.map(h => ({gi: h.gi, s: globalChars[h.ai].s, e: globalChars[h.ai].e}));
  let hits = main.length;
  for(const h of other){
    if(times[h.gi]) continue;
    times[h.gi] = {s: h.s, e: h.e};
    hits++;
  }
  // 逐句視窗的第一個詞會被拉長到視窗開頭，這時用整首那份校正：
  //   整首有對到同一個字就用它的詞級時間；整首把整句的第一個詞聽錯了
  //   （例如「絶対」聽成「天体」）就用那一段的分段起點當起唱。
  if(!useGlobal && times[0] && times[0].s <= window[0] + 0.15){
    const same = gHits.find(h => h.gi === 0);
    if(same){
      times[0] = {s: globalChars[same.ai].s, e: globalChars[same.ai].e};
    } else {
      const g = gHits.find(h => h.gi <= 2);
      const t = g ? globalChars[g.ai].s : null;
      const seg = t != null ? asr.global.find(x => x.s <= t && t <= x.e) : null;
      if(seg){
        const next = times[1] ? times[1].s : times[0].e;
        times[0] = {s: seg.s, e: Math.min(times[0].e, next)};
      }
    }
  }
  // 沒對到的字：夾在前後兩個對到的字之間；句首用前面的縫，句尾用後面的縫。
  const known = [];
  for(let gi = 0; gi < glyphs.length; gi++) if(times[gi]) known.push(gi);
  for(let gi = 0; gi < glyphs.length; gi++){
    if(times[gi]) continue;
    const before = [...known].reverse().find(k => k < gi);
    const after = known.find(k => k > gi);
    if(before != null && after != null){
      const b = times[before].e, a = times[after].s;
      const span = Math.max(0.04, a - b);
      const step = span / (after - before);
      const s = b + step * (gi - before);
      times[gi] = {s, e: s + step};
    } else if(before != null){
      times[gi] = {s: times[before].e, e: times[before].e};
    } else if(after != null){
      times[gi] = {s: times[after].s, e: times[after].s};
    }
  }
  // 句內的字要往前不往後：後面的字不能早於前面的字唱完。
  for(let gi = 1; gi < glyphs.length; gi++){
    if(!times[gi]) continue;
    if(times[gi].s < times[gi - 1].e) times[gi].s = times[gi - 1].e;
    if(times[gi].e < times[gi].s) times[gi].e = times[gi].s;
  }
  const cover = hits / glyphs.length;
  if(!known.length){
    // 一個字都沒對上：整句平均分配到 ASR 視窗。
    const [ws, we] = window;
    const span = Math.max(0.4, we - ws);
    glyphs.forEach((_, gi) => {
      times[gi] = {s: ws + span * gi / glyphs.length, e: ws + span * (gi + 1) / glyphs.length};
    });
  }
  const first = times[0], last = times[times.length - 1];
  const start = first.s, end = last.e;
  out.push({
    i: li,
    jp: lines[li],
    start: +start.toFixed(3),
    end: +end.toFixed(3),
    t: times.map(t => [+t.s.toFixed(3), +t.e.toFixed(3)]),
  });
  report.push({i: li, jp: lines[li], cover: +cover.toFixed(2), start: +start.toFixed(2), end: +end.toFixed(2)});
}

// 相鄰兩句不能重疊：把前一句的句尾收在下一句起唱之前（不移動下一句的字）。
for(let li = 1; li < out.length; li++){
  const prev = out[li - 1], cur = out[li];
  if(prev.end > cur.start - GAP){
    const limit = cur.start - GAP;
    if(limit <= prev.start) throw new Error(`第 ${prev.i + 1} 句與第 ${cur.i + 1} 句的時間重疊太多`);
    prev.end = +limit.toFixed(3);
    const last = prev.t[prev.t.length - 1];
    last[1] = Math.min(last[1], prev.end);
    if(last[1] < last[0]) last[1] = last[0];
  }
}

for(const line of out){
  if(!(line.start >= 0 && line.end > line.start && line.end <= AUDIO_END))
    throw new Error(`第 ${line.i + 1} 句的時間超出音檔長度`);
  if(line.i && line.start < out[line.i - 1].end) throw new Error(`第 ${line.i + 1} 句與前一句重疊`);
  for(const [s, e] of line.t)
    if(!Number.isFinite(s) || !Number.isFinite(e) || s > e || s < line.start - 1e-6 || e > line.end + 1e-6)
      throw new Error(`第 ${line.i + 1} 句的逐字時間超出句框`);
}

fs.writeFileSync(OUT, JSON.stringify({
  song: 'スターチス',
  note: '逐字填色時間軸：逐句視窗的 ASR 詞級時間戳（assets/ref/riot/statice-asr.json）對到官方歌詞表，只認完全相同的字。',
  lines: out,
}, null, 1) + '\n');

const ts = t => {
  const ms = Math.round(t * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
const srt = out.map((l, i) => `${i + 1}\n${ts(l.start)} --> ${ts(l.end)}\n${l.jp}\n${zhLines[i]}\n`).join('\n');
fs.writeFileSync(SRT, srt);
console.log(`${out.length} 句 → ${path.relative(root, OUT)} 與 ${path.relative(root, SRT)}`);
for(const r of report)
  console.log(`${String(r.i + 1).padStart(3)} ${String(Math.round(r.cover * 100)).padStart(4)}% ${r.start.toFixed(2).padStart(7)}→${r.end.toFixed(2).padStart(7)}  ${r.jp.slice(0, 26)}`);
