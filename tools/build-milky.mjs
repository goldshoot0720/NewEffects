#!/usr/bin/env node
// 〈ぐろーりーぐろーいん☆DAYS〉（TVアニメ『ふたりはミルキィホームズ』OP／ミルキィホームズ）の
// 逐字填色時間軸與日中雙語字幕。
//
// 時間軸來源兩份，句子各自擇優：
//   ・整首先用歌詞提示詞跑一次 whisper-cli（large-v3-turbo, DTW token 時間）：連續、不漂。
//   ・整首對不上的句子，另開視窗再跑一次：靠前後已對上的句子推估位置，只取視窗內的 token。
//
// 輸出：
//   assets/ref/milky/guroori-gurooin-days.json   每句的逐字時間（t＝日文、z＝繁中）
//   subtitles/guroori-gurooin-days.srt            日中雙語字幕
//
// 用法：node tools/build-milky.mjs [--asr] [--force]
//   --asr   只重跑 whisper（其餘沿用 .zwork/milky/ 的結果）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, '.zwork/milky');
const REF = path.join(ROOT, 'assets/ref/milky');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const AUDIO_END = 209.867;
const LEAD = 0.20;      // 歌詞卡比人聲早 0.2 秒上卡
const TAIL = 0.45;      // 唱完之後歌詞卡再多留的秒數

const readLines = file => fs.readFileSync(file, 'utf8').split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
const ja = readLines(path.join(REF, 'guroori-gurooin-days-ja.txt'));
const zh = readLines(path.join(REF, 'guroori-gurooin-days-zh.txt'));
if(ja.length !== zh.length) throw new Error(`歌詞 ${ja.length} 行 / 翻譯 ${zh.length} 行`);

// pv.js 的斷詞規則要完全一致，否則字數對不上，填色就會錯位。
const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'lyric-text.js'), 'utf8'), box);
const LyricText = box.window.LyricText;

const PUNCT = '、。・「」『』…,.';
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
    else if(/^[A-Za-z0-9]/.test(c)) out.push({t: c, latin: true, bk, w: Math.max(1, c.length * .45)});
    else if(PUNCT.includes(c) || /^[!?！？\-_~]+$/.test(c)) out.push({t: c, bk, w: .3, punct: true});
    else out.push({t: c, bk, w: 1});
  }
  return out;
}
function glyphs(line){
  const out = [];
  for(const u of tokenize(LyricText.clean(line))){
    if(u.sp) continue;
    for(const ch of [...u.t]){
      if(SKIP_FILL.test(ch)) continue;
      out.push(ch);
    }
  }
  return out;
}
function normChar(c){
  c = c.normalize('NFKC');
  if(c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c.toLowerCase();
}
const same = (a, b) => normChar(a) === normChar(b);

function asrChars(words){
  const out = [];
  for(const w of words){
    const cs = [...w.w].filter(c => c && !SKIP_FILL.test(c));
    if(!cs.length) continue;
    const span = Math.max(1e-3, w.e - w.s);
    cs.forEach((c, k) => out.push({c, s: w.s + span * k / cs.length, e: w.s + span * (k + 1) / cs.length}));
  }
  return out;
}
function align(chars, targets){
  const n = chars.length, m = targets.length, INF = 1 << 30;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = new Uint8Array((n + 1) * (m + 1));
  for(let i = 1; i <= n; i++){
    const cur = new Array(m + 1).fill(INF);
    cur[0] = i;
    for(let j = 1; j <= m; j++){
      const cost = same(chars[i - 1].c, targets[j - 1].c) ? 0 : 1;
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
    if(mv === 0){
      if(same(chars[i - 1].c, targets[j - 1].c)) pairs.push([i - 1, j - 1]);
      i--; j--;
    }
    else if(mv === 1) i--;
    else j--;
  }
  pairs.reverse();
  return pairs;
}

// ── whisper-cli ────────────────────────────────────────────────────────
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'milky-'));
function runAsr(from, to, prompt){
  const wav = path.join(tmp, `w${from.toFixed(2)}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(Math.max(0.5, to - from)),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from.toFixed(2)}_${Math.random().toString(36).slice(2, 7)}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                '-t', '8', '-of', out];
  if(prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for(const seg of j.transcription || []){
    for(const t of seg.tokens || []){
      const w = (t.text || '').trim();
      if(!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(3), e: +(from + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  fs.rmSync(wav, {force: true});
  return {words, raw: j};
}
const promptFor = text => text.replace(/[()（）"“”]/g, ' ').replace(/\n+/g, ' ').trim();

const GLOBAL = path.join(WORK, 'cli-global.json');
const WINDOWS = path.join(WORK, 'cli-windows.json');
const lineGlyphs = ja.map(glyphs);
const zhGlyphs = zh.map(glyphs);

if(!fs.existsSync(GLOBAL)){
  console.log('→ 整首 whisper-cli…');
  const {words, raw} = runAsr(0, AUDIO_END, promptFor(ja.join('\n')));
  fs.writeFileSync(GLOBAL, JSON.stringify({words, raw}, null, 1));
  console.log(`   ${words.length} tokens`);
}
const globalData = JSON.parse(fs.readFileSync(GLOBAL, 'utf8'));
const globalWords = globalData.words;
const globalChars = asrChars(globalWords);

// 整首對到歌詞
const offsets = [];
{ let acc = 0; for(const g of lineGlyphs){ offsets.push(acc); acc += g.length; } }
const flatTargets = [];
lineGlyphs.forEach((g, li) => g.forEach(c => flatTargets.push({c, line: li})));
const globalHits = new Map();
for(const [ci, ti] of align(globalChars, flatTargets)){
  const line = flatTargets[ti].line;
  if(!globalHits.has(line)) globalHits.set(line, new Map());
  globalHits.get(line).set(ti - offsets[line], globalChars[ci]);
}

// ── 整首對不上的句子：推估視窗再跑一次 ────────────────────────────────
const need = [];
for(let li = 0; li < ja.length; li++){
  const g = lineGlyphs[li];
  const hit = globalHits.get(li);
  const n = hit ? hit.size : 0;
  if(n < Math.max(3, g.length * 0.6)) need.push(li);
}
console.log(`整首對上 ${ja.length - need.length}/${ja.length} 句，需要補跑 ${need.length} 句`);

const anchors = [];
for(let li = 0; li < ja.length; li++){
  const hit = globalHits.get(li);
  if(hit && hit.size >= Math.max(3, lineGlyphs[li].length * 0.5)){
    const times = [...hit.values()].sort((a, b) => a.s - b.s);
    anchors.push({li, start: times[0].s, end: times[times.length - 1].e});
  }
}
function estimate(li){
  const chars = lineGlyphs[li].length;
  const prev = [...anchors].reverse().find(a => a.li < li);
  const next = anchors.find(a => a.li > li);
  if(prev && next){
    const between = lineGlyphs.slice(prev.li, next.li).reduce((a, g) => a + g.length, 0);
    const used = lineGlyphs.slice(prev.li, li).reduce((a, g) => a + g.length, 0);
    const u = between ? used / between : 0;
    const start = prev.end + (next.start - prev.end) * u;
    const dur = Math.max(1.2, chars * 0.26);
    return {start: Math.max(0, start - 0.3), end: Math.min(AUDIO_END, start + dur + 0.6)};
  }
  if(prev) return {start: Math.max(0, prev.end + 0.1), end: Math.min(AUDIO_END, prev.end + 0.5 + chars * 0.3)};
  if(next) return {start: Math.max(0, next.start - chars * 0.3 - 0.4), end: Math.min(AUDIO_END, next.start)};
  return {start: 0, end: AUDIO_END};
}
const windowData = fs.existsSync(WINDOWS) ? JSON.parse(fs.readFileSync(WINDOWS, 'utf8')) : {};
for(const li of need){
  const {start, end} = estimate(li);
  const key = String(li);
  if(!windowData[key]){
    console.log(`   第 ${li + 1} 句視窗 ${start.toFixed(2)}–${end.toFixed(2)}…`);
    const {words} = runAsr(start, end, promptFor(ja[li]));
    windowData[key] = {window: [start, end], words};
  }
}
fs.writeFileSync(WINDOWS, JSON.stringify(windowData, null, 1));
fs.rmSync(tmp, {recursive: true, force: true});

const windowHits = new Map();
for(const [key, entry] of Object.entries(windowData)){
  const li = +key;
  const [ws, we] = entry.window;
  const words = entry.words.filter(w => {
    const mid = (w.s + w.e) / 2;
    return w.e > w.s && mid >= ws && mid <= we - 0.02;
  });
  const chars = asrChars(words);
  const targets = lineGlyphs[li].map(c => ({c}));
  const hits = new Map();
  for(const [ci, ti] of align(chars, targets)) hits.set(ti, chars[ci]);
  windowHits.set(li, hits);
}

// ── 合併 ──────────────────────────────────────────────────────────────
const raw = [];
const methods = [];
for(let li = 0; li < ja.length; li++){
  const gi = lineGlyphs[li];
  const times = new Array(gi.length).fill(null);
  const g = globalHits.get(li);
  const w = windowHits.get(li);
  const gCount = g ? g.size : 0;
  const wCount = w ? w.size : 0;
  let pick = null;
  if(gCount >= gi.length * 0.6 && gCount >= wCount) pick = 'global';
  else if(wCount >= gi.length * 0.6) pick = 'window';
  else if(gCount > 0) pick = 'global';
  else if(wCount > 0) pick = 'window';
  const src = pick === 'window' ? w : g;
  if(src && src.size){
    for(const [k, v] of src) times[k] = {s: +v.s.toFixed(3), e: +v.e.toFixed(3)};
  }
  // 沒對上的字用前後的字夾出來
  const known = times.map((t, k) => t ? k : -1).filter(k => k >= 0);
  for(let k = 0; k < times.length; k++){
    if(times[k]) continue;
    const before = known.filter(x => x < k).pop();
    const after = known.find(x => x > k);
    const b = before != null ? times[before].e : null;
    const a = after != null ? times[after].s : null;
    const s = b != null && a != null ? (b + a) / 2 : (b ?? a);
    times[k] = {s: +(s ?? 0).toFixed(3), e: +(s ?? 0).toFixed(3)};
  }
  // 單調化：時間不能倒退
  for(let k = 0; k < times.length; k++){
    if(times[k].e < times[k].s) times[k].e = times[k].s;
    if(k > 0 && times[k].s < times[k - 1].e) times[k].s = times[k - 1].e;
    if(times[k].e < times[k].s) times[k].e = times[k].s;
  }
  raw.push(times);
  methods.push(`${pick || 'even'}(${(src ? src.size : 0)}/${gi.length})`);
}
// 前一句與後一句撞在一起時，把後一句往前推
for(let li = 1; li < raw.length; li++){
  const prevEnd = raw[li - 1].at(-1).e;
  for(const t of raw[li]){
    if(t.s >= prevEnd) break;
    t.s = prevEnd;
    if(t.e < t.s) t.e = t.s;
  }
}

const lines = [];
for(let li = 0; li < ja.length; li++){
  const times = raw[li];
  const start = +times[0].s.toFixed(3);
  const end = +times.at(-1).e.toFixed(3);
  for(let k = 0; k < times.length; k++){
    if(times[k].s < start){ times[k].e = Math.max(times[k].e, start); times[k].s = start; }
    if(times[k].e > end){ times[k].s = Math.min(times[k].s, end); times[k].e = end; }
    if(times[k].e < times[k].s) times[k].e = times[k].s;
  }
  for(let k = 1; k < times.length; k++) if(times[k].s < times[k - 1].s) times[k].s = times[k - 1].s;
  const zhTimes = [];
  const M = zhGlyphs[li].length, N = times.length;
  for(let j = 0; j < M; j++){
    const k = Math.min(N - 1, Math.floor(j * N / Math.max(1, M)));
    zhTimes.push([times[k].s, times[k].e]);
  }
  lines.push({i: li, jp: LyricText.clean(ja[li]), start, end, t: times.map(x => [x.s, x.e]), z: zhTimes});
  console.log(`${String(li + 1).padStart(2)} ${start.toFixed(2)}-${end.toFixed(2)}  ${methods[li].padEnd(16)} ${ja[li]}`);
}
for(const line of lines){
  if(!(line.start >= 0 && line.end > line.start && line.end <= AUDIO_END))
    throw new Error(`第 ${line.i + 1} 句時間不合法：${line.start}-${line.end}`);
  if(line.i && line.start < lines[line.i - 1].end)
    throw new Error(`第 ${line.i + 1} 句與上一句重疊：${line.start} < ${lines[line.i - 1].end}`);
}

fs.writeFileSync(path.join(REF, 'guroori-gurooin-days.json'), JSON.stringify({
  song: 'ぐろーりーぐろーいん☆DAYS',
  note: '逐字填色時間軸：[開始, 唱完]。整首與逐句視窗兩份 whisper-cli（large-v3-turbo, DTW）對到歌詞後擇優，見 README.md。',
  lines,
}, null, 1) + '\n');

const stamp = t => {
  const ms = Math.round(t * 1000), pad = (v, n = 2) => String(v).padStart(n, '0');
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
};
const srt = [];
let prevEnd = 0;
for(let i = 0; i < lines.length; i++){
  const d = lines[i];
  const start = Math.max(prevEnd, d.start - LEAD);
  const next = lines[i + 1] ? lines[i + 1].start : d.end + 1.0;
  let end = Math.min(next - 0.05, d.end + TAIL);
  if(end <= start + 0.3) end = start + 0.9;
  prevEnd = end;
  srt.push(`${i + 1}\n${stamp(start)} --> ${stamp(end)}\n${ja[i]}\n${zh[i]}`);
}
fs.writeFileSync(path.join(ROOT, 'subtitles/guroori-gurooin-days.srt'), srt.join('\n\n') + '\n');
console.log(`\n${lines.length} 句 → assets/ref/milky/guroori-gurooin-days.json / subtitles/guroori-gurooin-days.srt`);
