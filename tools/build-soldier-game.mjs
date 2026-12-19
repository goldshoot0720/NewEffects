#!/usr/bin/env node
// 「soldier game」（ラブライブ！／rufome 歌ってみた）的逐字填色時間軸與中日雙語字幕。
//
// 時間軸來源有兩份，句子各自擇優：
//   ・整首一次跑 whisper-cli（-mc 0，不帶上下文）：連續、不漂，句子邊界最準。
//   ・每句各開一個視窗再跑一次：整首跑壞的句子（開頭的倒數、副歌前的空白）靠它補。
// 兩份都對不上的句子用人工句框均勻分配。
//
// 輸出：
//   assets/ref/rufome/soldier-game.json   每句的逐字時間（t＝日文、z＝繁中）
//   subtitles/soldier-game.srt            日中雙語字幕
//
// 用法：node tools/build-soldier-game.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, '.zwork/soldier');
const REF = path.join(ROOT, 'assets/ref/rufome');
const AUDIO_END = 223.643;
const LEAD = 0.20;      // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;      // 唱完之後歌詞卡再多留的秒數

const ja = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
const zh = fs.readFileSync(path.join(WORK, 'lyrics-zh.txt'), 'utf8')
  .split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
if (ja.length !== zh.length) throw new Error(`歌詞 ${ja.length} 行 / 翻譯 ${zh.length} 行`);

// pv.js 的斷詞規則要完全一致，否則字數對不上，填色就會錯位。
const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'lyric-text.js'), 'utf8'), box);
const LyricText = box.window.LyricText;

const PUNCT = '、。・「」『』…,.';
const SKIP_FILL = /[\s\p{P}\p{S}]/u;
function tokenize(text) {
  const out = []; let bk = false;
  const re = /([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]|[A-Za-z0-9'’!?！？\-_~]+|./gsu;
  for (const m of text.matchAll(re)) {
    const c = m[0];
    if (m[1]) { out.push({t: m[1], ruby: m[2], bk, w: m[1].length + .3}); continue; }
    if ('［《[(（'.includes(c)) { bk = true; continue; }
    if ('］》])）'.includes(c)) { bk = false; continue; }
    if (/^\s$/u.test(c)) out.push({t: ' ', sp: true, bk, w: .5});
    else if (/^[A-Za-z0-9]/.test(c)) out.push({t: c, latin: true, bk, w: Math.max(1, c.length * .45)});
    else if (PUNCT.includes(c) || /^[!?！？\-_~]+$/.test(c)) out.push({t: c, bk, w: .3, punct: true});
    else out.push({t: c, bk, w: 1});
  }
  return out;
}
// 一句唱出來的字：pv.js 的 attachFill 只會用到這些，逐字時間的個數必須完全相同。
function glyphs(line) {
  const out = [];
  for (const u of tokenize(LyricText.clean(line))) {
    if (u.sp) continue;
    for (const ch of [...u.t]) {
      if (SKIP_FILL.test(ch)) continue;
      out.push(ch);
    }
  }
  return out;
}
// 比對用的正規化：全形轉半形、片假名轉平假名、拉丁字母不分大小寫。
function normChar(c) {
  c = c.normalize('NFKC');
  if (c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c.toLowerCase();
}
const same = (a, b) => normChar(a) === normChar(b);

// ASR 的 token → 每個字一格（詞內均分時間）
function asrChars(words) {
  const out = [];
  for (const w of words) {
    const cs = [...w.w].filter(c => c && !SKIP_FILL.test(c));
    if (!cs.length) continue;
    const span = Math.max(1e-3, w.e - w.s);
    cs.forEach((c, k) => out.push({c, s: w.s + span * k / cs.length, e: w.s + span * (k + 1) / cs.length}));
  }
  return out;
}

// Levenshtein 對齊：只留下文字完全相同的配對
function align(chars, targets) {
  const n = chars.length, m = targets.length, INF = 1 << 30;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = new Uint8Array((n + 1) * (m + 1));
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(INF);
    cur[0] = i;
    for (let j = 1; j <= m; j++) {
      const cost = same(chars[i - 1].c, targets[j - 1].c) ? 0 : 1;
      const d = prev[j - 1] + cost, u = prev[j] + 1, l = cur[j - 1] + 1;
      let best = d, mv = 0;
      if (u < best) { best = u; mv = 1; }
      if (l < best) { best = l; mv = 2; }
      cur[j] = best; back[i * (m + 1) + j] = mv;
    }
    prev = cur;
  }
  const pairs = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    const mv = back[i * (m + 1) + j];
    if (mv === 0) {
      // 只有文字完全相同才算對上：取代的配對會把別的字配到這一句。
      if (same(chars[i - 1].c, targets[j - 1].c)) pairs.push([i - 1, j - 1]);
      i--; j--;
    }
    else if (mv === 1) i--;
    else j--;
  }
  pairs.reverse();
  return pairs;
}

// ── 來源 A：整首一次跑的 ASR ──────────────────────────────────────────
const globalCli = JSON.parse(fs.readFileSync(path.join(WORK, 'cli-mc0.json'), 'utf8'));
const globalWords = [];
for (const seg of globalCli.transcription || []) {
  for (const t of seg.tokens || []) {
    const w = (t.text || '').trim();
    if (!w || w.startsWith('_') || w.startsWith('[')) continue;
    const o = t.offsets || {};
    globalWords.push({w, s: +(o.from || 0) / 1000, e: +(o.to || 0) / 1000});
  }
}
const lineGlyphs = ja.map(glyphs);
const zhGlyphs = zh.map(glyphs);
const offsets = [];
{
  let acc = 0;
  for (const g of lineGlyphs) { offsets.push(acc); acc += g.length; }
}
const flatTargets = [];
lineGlyphs.forEach((g, li) => g.forEach(c => flatTargets.push({c, line: li})));
const globalHits = new Map();
for (const [ci, ti] of align(asrChars(globalWords), flatTargets)) {
  const line = flatTargets[ti].line;
  if (!globalHits.has(line)) globalHits.set(line, new Map());
  globalHits.get(line).set(ti - offsets[line], asrChars(globalWords)[ci]);
}

// ── 來源 B：每句各開一個視窗的 ASR ───────────────────────────────────
// whisper-cli 會把音訊補成 30 秒，視窗外面的 token 是補出來的幻聽，要丟掉。
const lineAsr = JSON.parse(fs.readFileSync(path.join(WORK, 'lines-asr.json'), 'utf8'));
const windowHits = lineAsr.map(entry => {
  const [ws, we] = entry.window;
  const words = entry.words.filter(w => {
    const mid = (w.s + w.e) / 2;
    return w.e > w.s && mid >= ws && mid <= we - 0.05;
  });
  const chars = asrChars(words);
  const targets = lineGlyphs[entry.i].map(c => ({c}));
  const hits = new Map();
  for (const [ci, ti] of align(chars, targets)) hits.set(ti, chars[ci]);
  return hits;
});

// ── 人工覆寫：倒數與幾句整首、逐句都對不準 ────────────────────────────
// [起, 訖, 這段幾個字]
const OVERRIDES = {
  0:  [[17.02, 18.41, 5], [18.41, 20.75, 3], [20.75, 23.09, 3], [23.09, 25.00, 4], [25.00, 27.00, 5]],
  1:  [[27.00, 28.00, 5], [28.00, 31.00, 4]],
  // 「It's soldier game」被聽成日文的「いっしょじゃ」，字對不上，只能用整首 ASR 的時間。
  11: [[69.60, 70.90, 14]],
  13: [[74.00, 77.50, 5], [77.50, 81.00, 3], [81.00, 84.50, 3], [84.50, 89.60, 4], [90.00, 92.00, 5]],
  26: [[161.00, 163.00, 6]],
};

function overrideTimes(count, ranges) {
  const out = new Array(count).fill(null);
  let at = 0;
  for (const [s, e, n] of ranges) {
    const span = Math.max(0.02, e - s);
    for (let k = 0; k < n && at < count; k++) {
      out[at] = {s: +(s + span * k / n).toFixed(3), e: +(s + span * (k + 1) / n).toFixed(3)};
      at++;
    }
  }
  while (at < count) { out[at] = {s: ranges.at(-1)[1], e: ranges.at(-1)[1]}; at++; }
  return out;
}

const raw = [];
const methods = [];
for (let li = 0; li < ja.length; li++) {
  const gi = lineGlyphs[li];
  const times = new Array(gi.length).fill(null);
  let method = 'even';

  if (OVERRIDES[li]) {
    const ov = overrideTimes(gi.length, OVERRIDES[li]);
    for (let k = 0; k < gi.length; k++) times[k] = ov[k];
    method = 'override';
  } else {
    const g = globalHits.get(li);
    const w = windowHits[li];
    const gCount = g ? g.size : 0;
    const wCount = w ? w.size : 0;
    // 兩份都對得上時用整首的（時間連續），只有一份對得上就用那份。
    let pick = null;
    if (gCount >= gi.length * 0.6 && gCount >= wCount) pick = 'global';
    else if (wCount >= gi.length * 0.6) pick = 'window';
    else if (gCount > 0) pick = 'global';
    else if (wCount > 0) pick = 'window';
    const src = pick === 'window' ? w : g;
    if (src && src.size) {
      for (const [k, v] of src) times[k] = {s: +v.s.toFixed(3), e: +v.e.toFixed(3)};
      method = `${pick}(${src.size}/${gi.length})`;
    }
    // 沒對上的字用前後的字夾出來
    const known = times.map((t, k) => t ? k : -1).filter(k => k >= 0);
    for (let k = 0; k < times.length; k++) {
      if (times[k]) continue;
      const before = known.filter(x => x < k).pop();
      const after = known.find(x => x > k);
      const b = before != null ? times[before].e : null;
      const a = after != null ? times[after].s : null;
      const s = b != null && a != null ? (b + a) / 2 : (b ?? a);
      times[k] = {s: +(s ?? 0).toFixed(3), e: +(s ?? 0).toFixed(3)};
    }
  }

  // 單調化：時間不能倒退
  for (let k = 0; k < times.length; k++) {
    if (times[k].e < times[k].s) times[k].e = times[k].s;
    if (k > 0 && times[k].s < times[k - 1].e) times[k].s = times[k - 1].e;
    if (times[k].e < times[k].s) times[k].e = times[k].s;
  }
  raw.push(times);
  methods.push(method);
}

// 兩份 ASR 的時間會有零點幾秒的漂移，前一句與後一句可能撞在一起。
// 撞到的時候把後一句往前推（保留字與字之間的相對長度），句與句就不會重疊。
for (let li = 1; li < raw.length; li++) {
  const prevEnd = raw[li - 1].at(-1).e;
  for (const t of raw[li]) {
    if (t.s >= prevEnd) break;
    t.s = prevEnd;
    if (t.e < t.s) t.e = t.s;
  }
}

const lines = [];
for (let li = 0; li < ja.length; li++) {
  const times = raw[li];
  const start = +times[0].s.toFixed(3);
  const end = +times.at(-1).e.toFixed(3);
  for (let k = 0; k < times.length; k++) {
    if (times[k].s < start) { times[k].e = Math.max(times[k].e, start); times[k].s = start; }
    if (times[k].e > end) { times[k].s = Math.min(times[k].s, end); times[k].e = end; }
    if (times[k].e < times[k].s) times[k].e = times[k].s;
  }
  for (let k = 1; k < times.length; k++) if (times[k].s < times[k - 1].s) times[k].s = times[k - 1].s;

  // 繁中逐字：中文與日文字數不同，依相對位置對應回日文的時間軸。
  const zhTimes = [];
  const M = zhGlyphs[li].length, N = times.length;
  for (let j = 0; j < M; j++) {
    const k = Math.min(N - 1, Math.floor(j * N / Math.max(1, M)));
    zhTimes.push([times[k].s, times[k].e]);
  }

  lines.push({
    i: li,
    jp: LyricText.clean(ja[li]),
    start,
    end,
    t: times.map(x => [x.s, x.e]),
    z: zhTimes,
  });
  console.log(`${String(li + 1).padStart(2)} ${start.toFixed(2)}-${end.toFixed(2)}  ` +
              `${methods[li].padEnd(16)} ${ja[li]}`);
}

// 檢查：句子不能重疊、超出音檔
for (const line of lines) {
  if (!(line.start >= 0 && line.end > line.start && line.end <= AUDIO_END))
    throw new Error(`第 ${line.i + 1} 句時間不合法：${line.start}-${line.end}`);
  if (line.i && line.start < lines[line.i - 1].end)
    throw new Error(`第 ${line.i + 1} 句與上一句重疊：${line.start} < ${lines[line.i - 1].end}`);
}

fs.writeFileSync(path.join(REF, 'soldier-game.json'), JSON.stringify({
  song: 'soldier game',
  note: '逐字填色時間軸：[開始, 唱完]。整首與逐句兩份 whisper-cli（large-v3-turbo, DTW）對到歌詞後擇優；倒數與空白段落用人工句框，見 README.md。',
  lines,
}, null, 1) + '\n');

const stamp = t => {
  const ms = Math.round(t * 1000), pad = (v, n = 2) => String(v).padStart(n, '0');
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
};
const srt = [];
let prevEnd = 0;
for (let i = 0; i < lines.length; i++) {
  const d = lines[i];
  const start = Math.max(prevEnd, d.start - LEAD);
  const next = lines[i + 1] ? lines[i + 1].start : d.end + 1.0;
  let end = Math.min(next - 0.05, d.end + TAIL);
  if (end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  srt.push(`${i + 1}\n${stamp(start)} --> ${stamp(end)}\n${ja[i]}\n${zh[i]}`);
}
fs.writeFileSync(path.join(ROOT, 'subtitles/soldier-game.srt'), srt.join('\n\n') + '\n');
console.log(`\n${lines.length} 句 → assets/ref/rufome/soldier-game.json / subtitles/soldier-game.srt`);
