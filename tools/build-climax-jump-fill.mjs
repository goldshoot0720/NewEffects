#!/usr/bin/env node
// Climax Jump（AAA DEN-O form／道明寺ここあ カバー）：中日雙語字幕與 PV 卡拉OK填色時間軸。
//
// 輸入：
//   assets/ref/riot/climax-jump-lyrics-ja.txt   日文歌詞（60 行，句次即字幕句次）
//   assets/ref/riot/climax-jump-lyrics-zh.txt   繁中翻譯（每句對一行）
//   assets/ref/riot/climax-jump-asr.json        faster-whisper 逐句詞級時間戳
// 輸出：
//   assets/ref/riot/climax-jump.json            每句 start/end 與逐字 [起,訖]
//   subtitles/climax-jump.srt                   中日雙語字幕
//
// 這張翻唱版和 AAA 原唱有兩處不一樣，字幕照錄音為準：
//   1. 副歌裡「Time tripin'ride」那一段，ASR 會聽成英文（Be right／Let the dream feel right／
//      Time to dream be right），逐句提示詞對齊後確認位置一致，因此併入同一句，不另立字幕。
//   2. 原曲中段「Y to the E to the A to the H…」的饒舌段落，這版改成純器樂間奏（170–190 秒沒有人聲），
//      因此不列入字幕。
//
// 每句的起訖由 SPANS 決定：能用 ASR 的字級時間戳對上整句就用它，對不上（重複的副歌口號、
// 英文句、剛好被提示詞蓋掉的字）就整句平均分配，時間軸才不會歪掉。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/riot');
const JA = path.join(REF, 'climax-jump-lyrics-ja.txt');
const ZH = path.join(REF, 'climax-jump-lyrics-zh.txt');
const ASR = path.join(REF, 'climax-jump-asr.json');
const OUT = path.join(REF, 'climax-jump.json');
const SRT = path.join(root, 'subtitles', 'climax-jump.srt');
const AUDIO_END = 243.241;      // Climax Jump - AAA DEN-O form ／ 道明寺ここあ カバー 的長度
const GAP = 0.02;               // 相鄰兩句之間留的縫

// 每句的起唱與收尾（秒）。用逐句視窗的 ASR 詞級時間戳、再用 whisper-cli（DTW）抽查核對。
const SPANS = [
  [5.36, 10.24], [11.00, 16.82], [17.34, 23.12], [23.15, 24.38], [24.38, 25.61],
  [25.61, 26.83], [26.83, 28.05], [28.05, 32.14], [32.56, 38.36], [38.36, 39.80],
  [39.80, 42.02], [42.05, 44.90], [45.00, 50.78], [50.78, 55.40], [55.40, 62.02],
  [62.02, 64.00], [64.00, 66.44], [66.44, 67.84], [67.84, 72.54], [73.08, 78.78],
  [78.85, 80.88], [81.04, 82.94], [83.30, 85.30], [85.60, 87.90], [87.90, 90.58],
  [90.58, 94.76], [95.96, 99.90], [100.80, 101.76], [101.76, 104.02], [104.54, 106.94],
  [106.98, 112.22], [113.10, 117.50], [117.50, 124.60], [124.90, 126.72], [126.72, 128.42],
  [128.42, 130.49], [130.49, 134.50], [135.16, 140.98], [141.18, 142.90], [143.46, 144.28],
  [144.30, 145.94], [147.24, 152.30], [152.30, 156.32], [157.62, 161.04], [161.04, 164.44],
  [164.12, 168.96], [191.36, 196.56], [196.52, 203.50], [203.50, 205.30], [205.30, 207.90],
  [207.92, 210.21], [210.21, 214.49], [214.49, 220.04], [220.40, 221.68], [222.44, 225.30],
  [226.39, 227.88], [227.88, 230.78], [230.78, 233.68], [233.68, 236.58], [236.58, 239.38],
];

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

const lines = fs.readFileSync(JA, 'utf8').split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
const zhLines = fs.readFileSync(ZH, 'utf8').split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
if(lines.length !== zhLines.length) throw new Error(`歌詞 ${lines.length} 行，翻譯 ${zhLines.length} 行`);
if(lines.length !== SPANS.length) throw new Error(`歌詞 ${lines.length} 行，時間軸 ${SPANS.length} 行`);
const asr = JSON.parse(fs.readFileSync(ASR, 'utf8'));
if(asr.lines.length !== lines.length) throw new Error(`歌詞 ${lines.length} 行，ASR ${asr.lines.length} 行`);

const out = [];
const report = [];

for(let li = 0; li < lines.length; li++){
  const glyphs = glyphsOf(lines[li]);
  const [spanStart, spanEnd] = SPANS[li];
  const groups = asr.lines[li].groups || [];
  // ASR 的字級時間戳攤平成逐字時間：同一組內平均分配。
  const times = new Array(glyphs.length).fill(null);
  const groupChars = groups.map(g => g[0]);
  const joined = groupChars.join('');
  let cover = 0;
  if(joined === glyphs.join('')){
    let gi = 0;
    for(const [text, s, e] of groups){
      const n = [...text].length;
      const span = Math.max(0.01, e - s);
      for(let k = 0; k < n; k++){
        times[gi] = {s: s + span * k / n, e: s + span * (k + 1) / n};
        gi++;
      }
    }
    cover = 1;
  } else {
    // 對不上整句（重複的口號、英文句、提示詞蓋掉幾個字）：整句平均分配。
    const span = spanEnd - spanStart;
    glyphs.forEach((_, gi) => {
      times[gi] = {s: spanStart + span * gi / glyphs.length, e: spanStart + span * (gi + 1) / glyphs.length};
    });
  }
  // 句框與字級時間差太多時（ASR 把頭幾個字拉到視窗開頭），整句平移到句框裡。
  if(cover){
    const shift = spanStart - times[0].s;
    if(Math.abs(shift) > 0.05 && Math.abs(shift) < 0.9){
      for(const t of times){ t.s += shift; t.e += shift; }
    } else if(Math.abs(shift) >= 0.9){
      for(const t of times){ t.s = spanStart; t.e = spanStart; }
      const span = spanEnd - spanStart;
      glyphs.forEach((_, gi) => {
        times[gi] = {s: spanStart + span * gi / glyphs.length, e: spanStart + span * (gi + 1) / glyphs.length};
      });
    }
  }
  // 句內的字要往前不往後：後面的字不能早於前面的字唱完。
  for(let gi = 1; gi < glyphs.length; gi++){
    if(times[gi].s < times[gi - 1].e) times[gi].s = times[gi - 1].e;
    if(times[gi].e < times[gi].s) times[gi].e = times[gi].s;
  }
  // 句框收邊：頭尾的字不能超出這句的起訖。
  for(const t of times){
    if(t.s < spanStart) t.s = spanStart;
    if(t.e > spanEnd) t.e = spanEnd;
    if(t.e < t.s) t.e = t.s;
  }
  const start = Math.max(spanStart, times[0].s);
  const end = Math.min(spanEnd, Math.max(...times.map(t => t.e)));
  for(const t of times){
    if(t.s < start) t.s = start;
    if(t.s > end) t.s = end;
    if(t.e > end) t.e = end;
    if(t.e < t.s) t.e = t.s;
  }
  for(let gi = 1; gi < glyphs.length; gi++){
    if(times[gi].s < times[gi - 1].e) times[gi].s = times[gi - 1].e;
    if(times[gi].s > end) times[gi].s = end;
    if(times[gi].e < times[gi].s) times[gi].e = times[gi].s;
  }
  if(end <= start) throw new Error(`第 ${li + 1} 句的句框長度不對`);
  out.push({
    i: li,
    jp: lines[li],
    start: +start.toFixed(3),
    end: +end.toFixed(3),
    t: times.map(t => [+t.s.toFixed(3), +t.e.toFixed(3)]),
  });
  report.push({i: li, cover, start: +start.toFixed(2), end: +end.toFixed(2), jp: lines[li]});
}

// 相鄰兩句不能重疊：把前一句的句尾收在下一句起唱之前（不移動下一句的字）。
for(let li = 1; li < out.length; li++){
  const prev = out[li - 1], cur = out[li];
  if(prev.end > cur.start - GAP){
    const limit = cur.start - GAP;
    if(limit <= prev.start) throw new Error(`第 ${prev.i + 1} 句與第 ${cur.i + 1} 句的時間重疊太多`);
    prev.end = +limit.toFixed(3);
    for(const t of prev.t){
      if(t[1] > prev.end) t[1] = prev.end;
      if(t[0] > t[1]) t[0] = t[1];
    }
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
  song: 'Climax Jump',
  note: '逐字填色時間軸：逐句視窗的 ASR 詞級時間戳（assets/ref/riot/climax-jump-asr.json）對到官方歌詞表；對不上的句子改用整句平均分配。',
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
  console.log(`${String(r.i + 1).padStart(3)} ${r.cover ? 'ASR' : 'avg'} ${r.start.toFixed(2).padStart(7)}→${r.end.toFixed(2).padStart(7)}  ${r.jp.slice(0, 26)}`);
