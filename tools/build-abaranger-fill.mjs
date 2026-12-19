#!/usr/bin/env node
// 爆竜戦隊アバレンジャー（初瀬川岬×神代銀河 カバー）：
// 把歌詞逐字對到音訊，產生 PV 卡拉OK填色用的「逐個字」時間軸。
//
// 輸入：
//   assets/ref/abaranger/lyrics-ja.txt      39 行日文歌詞（歌ネット原文，依實際唱出的樂句拆句）
//   assets/ref/abaranger/lyrics-zh.txt      39 行繁中翻譯
//   assets/ref/abaranger/timings-ja.json    句框（起訖）：ASR 詞級時間戳 + 預告詞人工校過
//   assets/ref/abaranger/asr.json           faster-whisper 整首詞級時間戳
// 輸出：
//   assets/ref/abaranger/abaranger.json     每句 start/end 與逐字 [起,訖]
//   subtitles/abaranger.srt                 中日雙語字幕
//
// 為什麼這首要用人工句框：
//   這首cover把一分半鐘的OP拉長成四分多鐘，150.54–182.06 之間是長達三十幾秒的純
//   伴奏（沒有歌詞），整首一次對齊會把後面的句子往前拖。句框先框好，再用 ASR 的
//   詞級時間戳細分每個字，錯位風險最小。
//
// 為什麼對不上的字要插值：
//   ASR 把「アバレ」聽成「暴れ」、「まくれ」聽成「まっ暮れ」，字形不同但位置對得上；
//   這些字夾在前後兩個對到的字之間，用中間的縫平均分就好。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/abaranger');
const JA = path.join(REF, 'lyrics-ja.txt');
const ZH = path.join(REF, 'lyrics-zh.txt');
const TIMINGS = path.join(REF, 'timings-ja.json');
const ASR = path.join(REF, 'asr.json');
const OUT = path.join(REF, 'abaranger.json');
const SRT = path.join(root, 'subtitles', 'abaranger.srt');

const LEAD = 0.20;   // 歌詞卡比人聲早 0.2 秒上卡，只開始填第一個字
const TAIL = 0.45;   // 唱完之後歌詞卡再多留 0.45 秒
const SKIP = /[\s\p{P}\p{S}]/u;

// 播放器用的斷詞規則要跟 pv.js 完全一致，否則字數對不上就會填錯位置。
const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'lyric-text.js'), 'utf8'), box);
const LyricText = box.window.LyricText;

function normChar(c) {
  c = c.normalize('NFKC');
  if(c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c;
}

// 一句歌詞要填色的字：去掉標點與空白後的每一個字（順序與 pv.js 的 attachFill 一致）。
function glyphsOf(line) {
  const out = [];
  for(const c of LyricText.clean(line)) {
    if(SKIP.test(c)) continue;
    out.push(normChar(c));
  }
  return out;
}

// ASR 的詞級時間戳攤平成字級時間：詞內平均分配。
function charsOf(segments, win) {
  const chars = [];
  for(const seg of segments){
    for(const w of seg.words || []){
      const text = [...w.w].filter(c => !SKIP.test(c));
      if(!text.length) continue;
      let s = w.s, e = w.e;
      if(win){ s = Math.max(s, win[0]); e = Math.min(e, win[1]); if(e <= s) continue; }
      const span = Math.max(1e-6, e - s);
      text.forEach((c, k) => chars.push({
        c: normChar(c),
        s: s + span * k / text.length,
        e: s + span * (k + 1) / text.length,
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
  while(i > 0 && j > 0){
    const mv = back[i * (m + 1) + j];
    if(mv === 0){ pairs.push([i - 1, j - 1, A[i - 1].c === L[j - 1]]); i--; j--; }
    else if(mv === 1) i--;
    else j--;
  }
  pairs.reverse();
  return pairs;
}

const readLines = file => fs.readFileSync(file, 'utf8').split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
const lines = readLines(JA);
const zhLines = readLines(ZH);
if(lines.length !== zhLines.length) throw new Error(`歌詞 ${lines.length} 行，翻譯 ${zhLines.length} 行`);

const timings = JSON.parse(fs.readFileSync(TIMINGS, 'utf8'));
if(timings.lines.length !== lines.length) throw new Error(`歌詞 ${lines.length} 行，句框 ${timings.lines.length} 行`);

const asrData = JSON.parse(fs.readFileSync(ASR, 'utf8'));
const asrSegments = Array.isArray(asrData) ? asrData : (asrData.segments || asrData.global || []);

const out = [];
const report = [];

for(let li = 0; li < lines.length; li++){
  const glyphs = glyphsOf(lines[li]);
  const win = [timings.lines[li].start, timings.lines[li].end];
  const chars = charsOf(asrSegments, win);
  const pairs = align(chars, glyphs);
  const times = new Array(glyphs.length).fill(null);
  for(const [ai, gi, exact] of pairs){
    if(!exact) continue;
    times[gi] = {s: chars[ai].s, e: chars[ai].e};
  }
  const hits = times.filter(Boolean).length;

  // 對不上的字：夾在前後兩個對到的字之間平均分；句首用句框開頭，句尾用句框結尾。
  const known = [];
  for(let gi = 0; gi < glyphs.length; gi++) if(times[gi]) known.push(gi);
  for(let gi = 0; gi < glyphs.length; gi++){
    if(times[gi]) continue;
    const before = [...known].reverse().find(k => k < gi);
    const after = known.find(k => k > gi);
    if(before != null && after != null){
      const b = times[before].e, a = times[after].s;
      const step = Math.max(0.04, (a - b) / (after - before));
      const s = b + step * (gi - before);
      times[gi] = {s, e: s + step};
    } else if(before != null){
      times[gi] = {s: times[before].e, e: times[before].e};
    } else if(after != null){
      times[gi] = {s: times[after].s, e: times[after].s};
    } else {
      const step = Math.max(0.04, (win[1] - win[0]) / glyphs.length);
      const s = win[0] + step * gi;
      times[gi] = {s, e: s + step};
    }
  }

  // 句內的字要往前不往後：後面的字不能早於前面的字唱完。
  for(let gi = 1; gi < glyphs.length; gi++){
    if(times[gi].s < times[gi - 1].e) times[gi].s = times[gi - 1].e;
    if(times[gi].e < times[gi].s) times[gi].e = times[gi].s;
  }
  // 字框不能超出句框太多。
  for(let gi = 0; gi < glyphs.length; gi++){
    times[gi].s = Math.max(win[0] - 0.15, times[gi].s);
    times[gi].e = Math.min(win[1] + 0.15, Math.max(times[gi].e, times[gi].s + 0.02));
  }

  const t = times.map(x => [round(x.s, 3), round(x.e, 3)]);
  const start = t[0][0], end = t[t.length - 1][1];
  out.push({i: li, jp: lines[li], start: round(start, 3), end: round(end, 3), t});
  report.push(`${String(li + 1).padStart(3)} ${start.toFixed(2).padStart(7)} ${end.toFixed(2).padStart(7)} ${hits}/${glyphs.length} ${lines[li]}`);
}

function round(v, n){ const f = 10 ** n; return Math.round(v * f) / f; }

fs.writeFileSync(OUT, JSON.stringify({song: timings.song || '爆竜戦隊アバレンジャー', lines: out}, null, 1) + '\n');

const ts = t => {
  const ms = Math.round(Math.max(0, t) * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};

let prevEnd = 0;
const srt = [];
for(let i = 0; i < out.length; i++){
  const d = out[i];
  const start = Math.max(prevEnd, d.start - LEAD);
  const next = i + 1 < out.length ? out[i + 1].start : d.end + 1.0;
  let end = Math.min(next - 0.05, d.end + TAIL);
  if(end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  srt.push(`${i + 1}\n${ts(start)} --> ${ts(end)}\n${d.jp}\n${zhLines[i]}\n`);
}
fs.writeFileSync(SRT, srt.join('\n'));
console.log(report.join('\n'));
console.log(`${out.length} 句 → ${path.relative(root, OUT)} / ${path.relative(root, SRT)}`);
