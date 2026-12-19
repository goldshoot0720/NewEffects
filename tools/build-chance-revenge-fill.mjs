#!/usr/bin/env node
// 「Chance! & Revenge!」（安月名莉子／TVアニメ「幼なじみが絶対に負けないラブコメ」OP）的
// 逐字填色時間軸與中日雙語字幕。
//
// 輸入：
//   assets/ref/osamake/lyrics-ja.txt   官方歌詞表（78 行，句次即字幕句次）
//   assets/ref/osamake/lyrics-zh.txt   繁中翻譯（每句對一行）
//   .zwork/chance/asr-ja.json          whisper-cli 的逐語 token 時間戳
// 輸出：
//   assets/ref/osamake/chance-revenge.json   每句 start/end 與逐字 [起,訖]
//   subtitles/chance-revenge.srt             中日雙語字幕
//
// 這首歌的副歌大量是英文，歌詞表也中英日混排，對齊時的規則：
//   1. 英文不分大小寫（「Yes」對「yes」、「NoNoNo」對「no no no」），
//      日文照 tools/build-fill.py 的規則正規化（片假名轉平假名）。
//   2. whisper 聽不出漢字，只會把「能ある鷹は爪を隠すの」聽成「ノーアルタカバツメゴコックスノーク」
//      這種同音的片假名。所以漢字對不上是常態，這種字算「有對位但不是同一個字」：
//      句框用它的時間，填色則在旁邊對得上的字之間平均分配。
//   3. 歌詞表裡括號內的文字（イメージ通りアクティング　ラビリンス 之類）其實也會唱，
//      所以照樣跟著人聲對齊，不當成演出指示。
//
// 用法：node tools/build-chance-revenge-fill.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/osamake');
const JA = path.join(REF, 'lyrics-ja.txt');
const ZH = path.join(REF, 'lyrics-zh.txt');
const ASR = path.join(root, '.zwork/chance/asr-ja.json');
const OUT = path.join(REF, 'chance-revenge.json');
const SRT = path.join(root, 'subtitles/chance-revenge.srt');
const AUDIO_END = 224.427;
const LEAD = 0.20;      // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;      // 唱完之後歌詞卡再多留的秒數

// pv.js 的斷詞規則要完全一致，否則字數對不上就會填錯位置。
const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'lyric-text.js'), 'utf8'), box);
const LyricText = box.window.LyricText;

const pvSrc = fs.readFileSync(path.join(root, 'pv.js'), 'utf8');
const tokenizeSrc = pvSrc.match(/function tokenize\(text\)\{[\s\S]*?\n\}/)[0];
const punctSrc = pvSrc.match(/const PUNCT = '([^']*)';/)[1];
const skipSrc = pvSrc.match(/const SKIP_FILL = (.+);/)[1];
const tokenize = new Function('PUNCT', 'SKIP_FILL', `${tokenizeSrc}; return tokenize;`)(
  punctSrc, new Function(`return ${skipSrc};`)(),
);

// 比對用的正規化：全形轉半形、片假名轉平假名、英文不分大小寫。
function normChar(c) {
  c = c.normalize('NFKC');
  if (c >= '\uFF61' && c <= '\uFF9F') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  if (c >= '\u30A1' && c <= '\u30FA') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c.toLowerCase();
}

// 一句歌詞要填色的字：pv.js 的 tokenize 去掉空白與標點後的每一個字。
function glyphsOf(line) {
  const out = [];
  for (const u of tokenize(LyricText.clean(line))) {
    if (u.sp) continue;
    for (const ch of [...u.t]) {
      if (/[\s\p{P}\p{S}]/u.test(ch)) continue;
      out.push(normChar(ch));
    }
  }
  return out;
}

// ASR token → 逐字時間。token 內的字平均分配，零長度的 token 給一個最小寬度。
function asrChars(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const chars = [...(t.text || '')].filter(c => !/[\s\p{P}\p{S}]/u.test(c));
    if (!chars.length) continue;
    let s = Number(t.start), e = Number(t.end);
    if (!(e > s)) {
      // DTW 有時會給零長度：往前借一點點，下一個 token 的起點當訖。
      const next = tokens.slice(i + 1).find(x => Number(x.end) > s);
      e = next ? Math.min(Number(next.end), s + 0.08) : s + 0.05;
    }
    const span = (e - s) / chars.length;
    chars.forEach((c, k) => out.push({c: normChar(c), s: s + span * k, e: s + span * (k + 1)}));
  }
  return out;
}

// 整首歌一次 Levenshtein 對齊，回傳 [[歌詞字索引, ASR 字索引, 是否同一個字]]。
function align(lyric, asr) {
  const n = lyric.length, m = asr.length, INF = 1 << 30;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = [];
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(INF);
    cur[0] = i;
    const row = new Uint8Array(m + 1);
    for (let j = 1; j <= m; j++) {
      const cost = lyric[i - 1] === asr[j - 1].c ? 0 : 1;
      const d = prev[j - 1] + cost, u = prev[j] + 1, l = cur[j - 1] + 1;
      let best = d, mv = 0;
      if (u < best) { best = u; mv = 1; }
      if (l < best) { best = l; mv = 2; }
      cur[j] = best;
      row[j] = mv;
    }
    back.push(row);
    prev = cur;
  }
  const pairs = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    const mv = back[i - 1][j];
    if (mv === 0) {
      pairs.push([i - 1, j - 1, lyric[i - 1] === asr[j - 1].c]);
      i--; j--;
    } else if (mv === 1) i--;
    else j--;
  }
  pairs.reverse();
  return pairs;
}

const lines = fs.readFileSync(JA, 'utf8').split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
const zhLines = fs.readFileSync(ZH, 'utf8').split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
if (lines.length !== zhLines.length) throw new Error(`歌詞 ${lines.length} 行，翻譯 ${zhLines.length} 行`);
const asr = asrChars(JSON.parse(fs.readFileSync(ASR, 'utf8')));

const lyricChars = [];
const lineOf = [];
lines.forEach((line, li) => {
  glyphsOf(line).forEach(c => { lyricChars.push(c); lineOf.push(li); });
});
console.log(`歌詞 ${lines.length} 句 / ${lyricChars.length} 字　ASR ${asr.length} 字`);

const pairs = align(lyricChars, asr);
const slot = new Map();     // 歌詞字索引 → {s, e, exact}
for (const [lj, aj, exact] of pairs) slot.set(lj, {...asr[aj], exact});

// 每句：句框取這句對到的 ASR 字（有對位就算），填色只用同一個字的時間。
const out = [];
const report = [];
for (let li = 0; li < lines.length; li++) {
  const idxs = [];
  for (let k = 0; k < lineOf.length; k++) if (lineOf[k] === li) idxs.push(k);
  const times = new Array(idxs.length).fill(null);
  let hit = 0;
  idxs.forEach((k, gi) => {
    const s = slot.get(k);
    if (!s) return;
    times[gi] = {s: s.s, e: s.e, exact: s.exact};
    if (s.exact) hit++;
  });
  const placed = times.filter(Boolean);
  if (!placed.length) throw new Error(`第 ${li + 1} 句沒有對到任何字`);
  const winStart = Math.min(...placed.map(t => t.s));
  const winEnd = Math.max(...placed.map(t => t.e));
  // 對不上的字（whisper 把漢字聽成同音的片假名）：在旁邊對得上的字之間平均分配。
  const anchors = [];
  times.forEach((t, gi) => { if (t && t.exact) anchors.push(gi); });
  for (let gi = 0; gi < times.length; gi++) {
    if (times[gi]) continue;
    let p = gi - 1;
    while (p >= 0 && !(times[p] && times[p].exact)) p--;
    let q = gi + 1;
    while (q < times.length && !(times[q] && times[q].exact)) q++;
    let s, e;
    if (p >= 0 && q < times.length) { s = times[p].e; e = times[q].s; }
    else if (p >= 0) { s = times[p].e; e = winEnd; }
    else if (q < times.length) { s = winStart; e = times[q].s; }
    else { s = winStart; e = winEnd; }
    if (e < s) e = s;
    times[gi] = {s, e, exact: false};
  }
  // 這句裡沒有任何對得上的字：整句在句框裡平均分配。
  if (!anchors.length) {
    const span = (winEnd - winStart) / times.length;
    times.forEach((_, gi) => { times[gi] = {s: winStart + span * gi, e: winStart + span * (gi + 1), exact: false}; });
  }
  const start = winStart, end = winEnd;
  out.push({
    i: li,
    jp: lines[li],
    start: +start.toFixed(3),
    end: +end.toFixed(3),
    t: times.map(t => [+t.s.toFixed(3), +t.e.toFixed(3)]),
  });
  report.push({i: li, hit, total: idxs.length, start, end, jp: lines[li]});
}

// 單調化：後面的字不能早於前面的字唱完；整句框住每個字。
for (const line of out) {
  for (let k = 1; k < line.t.length; k++) {
    if (line.t[k][0] < line.t[k - 1][1]) line.t[k][0] = line.t[k - 1][1];
    if (line.t[k][1] < line.t[k][0]) line.t[k][1] = line.t[k][0];
  }
  for (const t of line.t) {
    if (t[0] < line.start) t[0] = line.start;
    if (t[1] > line.end) t[1] = line.end;
    if (t[1] < t[0]) t[1] = t[0];
  }
  line.start = +line.start.toFixed(3);
  line.end = +line.end.toFixed(3);
}

// 相鄰兩句不能重疊：前一句收在下一句起唱之前。
for (let li = 1; li < out.length; li++) {
  const prev = out[li - 1], cur = out[li];
  if (prev.end > cur.start - 0.05) {
    const limit = cur.start - 0.05;
    if (limit <= prev.start) throw new Error(`第 ${prev.i + 1} 句與第 ${cur.i + 1} 句重疊太多`);
    prev.end = +limit.toFixed(3);
    for (const t of prev.t) {
      if (t[1] > prev.end) t[1] = prev.end;
      if (t[0] > t[1]) t[0] = t[1];
    }
  }
}

for (const line of out) {
  if (!(line.start >= 0 && line.end > line.start && line.end <= AUDIO_END))
    throw new Error(`第 ${line.i + 1} 句的時間超出音檔長度`);
  if (line.i && line.start < out[line.i - 1].end) throw new Error(`第 ${line.i + 1} 句與前一句重疊`);
  for (const [s, e] of line.t)
    if (!Number.isFinite(s) || !Number.isFinite(e) || s > e + 1e-6 || s < line.start - 1e-6 || e > line.end + 1e-6)
      throw new Error(`第 ${line.i + 1} 句的逐字時間超出句框`);
}

fs.writeFileSync(OUT, JSON.stringify({
  song: 'Chance! & Revenge!',
  note: '逐字填色時間軸：whisper-cli（large.v3-turbo，DTW token 時間）對到官方歌詞表；英文不分大小寫，whisper 聽成同音片假名的漢字改用左右對得上的字之間平均分配。',
  lines: out,
}, null, 1) + '\n');

const ts = t => {
  const ms = Math.round(t * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
let prevEnd = 0;
const srt = out.map((l, i) => {
  const start = Math.max(prevEnd, l.start - LEAD);
  const nxt = i + 1 < out.length ? out[i + 1].start : l.end + 1.0;
  let end = Math.min(nxt - 0.05, l.end + TAIL);
  if (end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  return `${i + 1}\n${ts(start)} --> ${ts(end)}\n${l.jp}\n${zhLines[i]}\n`;
}).join('\n');
fs.writeFileSync(SRT, srt);
console.log(`${out.length} 句 → ${path.relative(root, OUT)} 與 ${path.relative(root, SRT)}`);
for (const r of report)
  console.log(`${String(r.i + 1).padStart(3)} ${r.hit}/${r.total} ${r.start.toFixed(2).padStart(7)}→${r.end.toFixed(2).padStart(7)}  ${r.jp.slice(0, 34)}`);
