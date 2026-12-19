#!/usr/bin/env node
// 〈弾けろ!しーきゅーぶ!〉逐字時間軸的逐句校正。
//
// tools/build-fill.py 用整首歌一次對齊，DTW 的 token 時間偶爾會往前飄
// （例如「仲間と」被配到後面那句「Yeah!」的時間），造成兩句重疊或句中大洞。
// 這裡對每一句單獨開一個小視窗再跑一次 whisper-cli（large-v3-turbo，DTW），
// 提示詞就是那一句的歌詞，再做一次逐字對齊；對得上的字用新時間，
// 對不上的字用前後的字夾出來，最後整首做一次單調化。
//
// 輸入： .zwork/c3bu/fill.json          （build-fill.py 的初版）
// 輸出： .zwork/c3bu/fill-fixed.json
//
// 用法：node tools/fix-c3bu-fill.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, '.zwork/c3bu');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const AUDIO_END = 232.95;

const fill = JSON.parse(fs.readFileSync(path.join(WORK, 'fill.json'), 'utf8'));
const lines = fill.lines;
const ja = fs.readFileSync(path.join(ROOT, 'assets/ref/c3bu/hajikero-shikyubu-lyrics-ja.txt'), 'utf8')
  .split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());

// ── 字元處理（與 tools/build-fill.py 同一套規則）────────────────────
const SKIP = /[\s\p{P}\p{S}]/u;
function normChar(c) {
  c = c.normalize('NFKC');
  if (c.length !== 1) c = c.normalize('NFC');
  if (c >= 'ァ' && c <= 'ヺ') c = String.fromCharCode(c.charCodeAt(0) - 0x60);
  return c.toLowerCase();
}
function glyphs(line) {
  const out = [];
  for (const ch of line) {
    if (SKIP.test(ch)) continue;
    out.push(normChar(ch));
  }
  return out;
}
function align(chars, targets) {
  const n = chars.length, m = targets.length, INF = 1 << 30;
  let prev = Array.from({length: m + 1}, (_, j) => j);
  const back = new Uint8Array((n + 1) * (m + 1));
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(INF);
    cur[0] = i;
    for (let j = 1; j <= m; j++) {
      const cost = chars[i - 1] === targets[j - 1] ? 0 : 1;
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
      if (chars[i - 1] === targets[j - 1]) pairs.push([i - 1, j - 1]);
      i--; j--;
    } else if (mv === 1) i--;
    else j--;
  }
  pairs.reverse();
  return pairs;
}

// ── whisper-cli ────────────────────────────────────────────────────
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c3bu-fix-'));
function runAsr(from, to, prompt) {
  const wav = path.join(tmp, `w${from.toFixed(2)}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(Math.max(0.5, to - from)),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from.toFixed(2)}_${Math.random().toString(36).slice(2, 7)}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                '-t', '8', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      if (o.from == null || o.to == null) continue;
      words.push({w, s: +(from + o.from / 1000).toFixed(3), e: +(from + o.to / 1000).toFixed(3)});
    }
  }
  fs.rmSync(wav, {force: true});
  return words;
}
function asrChars(words) {
  const out = [];
  for (const w of words) {
    const cs = [...w.w].map(normChar).filter(c => c && !SKIP.test(c));
    if (!cs.length) continue;
    const span = Math.max(1e-3, w.e - w.s);
    cs.forEach((c, k) => out.push({c, s: w.s + span * k / cs.length, e: w.s + span * (k + 1) / cs.length}));
  }
  return out;
}

const windows = {};
function windowFor(i) {
  if (windows[i]) return windows[i];
  const prev = lines[i - 1] ? lines[i - 1].end : 0;
  const next = lines[i + 1] ? lines[i + 1].start : AUDIO_END;
  const from = Math.max(0, Math.min(lines[i].start - 0.7, prev - 0.4));
  const to = Math.min(AUDIO_END, Math.max(lines[i].end + 0.7, next + 0.4));
  windows[i] = [from, to];
  return windows[i];
}

// ── 逐句重跑 ───────────────────────────────────────────────────────
const fixed = [];
for (let i = 0; i < lines.length; i++) {
  const target = glyphs(ja[i]);
  const [from, to] = windowFor(i);
  const words = runAsr(from, to, ja[i].replace(/[()（）"“”]/g, ' ').trim());
  const chars = asrChars(words.filter(w => {
    const mid = (w.s + w.e) / 2;
    return w.e > w.s && mid >= from - 0.05 && mid <= to + 0.05;
  }));
  const hits = new Map();
  for (const [ci, ti] of align(chars, target)) hits.set(ti, chars[ci]);
  const times = new Array(target.length).fill(null);
  for (const [k, v] of hits) times[k] = {s: v.s, e: v.e};

  // 對不上的字用前後的字夾出來
  const known = times.map((t, k) => (t ? k : -1)).filter(k => k >= 0);
  for (let k = 0; k < times.length; k++) {
    if (times[k]) continue;
    const before = known.filter(x => x < k).pop();
    const after = known.find(x => x > k);
    const b = before != null ? times[before].e : null;
    const a = after != null ? times[after].s : null;
    const s = b != null && a != null ? (b + a) / 2 : (b ?? a);
    times[k] = {s: s ?? 0, e: s ?? 0};
  }
  // 單調化
  for (let k = 0; k < times.length; k++) {
    if (times[k].e < times[k].s) times[k].e = times[k].s;
    if (k > 0 && times[k].s < times[k - 1].e) times[k].s = times[k - 1].e;
    if (times[k].e < times[k].s) times[k].e = times[k].s;
  }
  const rate = hits.size / Math.max(1, target.length);
  const use = rate >= 0.55;
  const t = (use ? times.map(x => [x.s, x.e]) : lines[i].t).map(x => [+x[0], +x[1]]);
  const start = t.length ? t[0][0] : lines[i].start;
  const end = t.length ? t[t.length - 1][1] : lines[i].end;
  fixed.push({i, jp: lines[i].jp, start: +start.toFixed(3), end: +end.toFixed(3), t});
  console.log(`${String(i + 1).padStart(2)} ${start.toFixed(2)}-${end.toFixed(2)}  ${(use ? `視窗 ${hits.size}/${target.length}` : `沿用原檔 ${(rate * 100).toFixed(0)}%`)}  ${ja[i]}`);
}
fs.rmSync(tmp, {recursive: true, force: true});

// ── 整首單調化：後一句不能早於前一句結束 ─────────────────────────
for (let i = 1; i < fixed.length; i++) {
  const prevEnd = fixed[i - 1].end;
  if (fixed[i].start >= prevEnd) continue;
  const shift = prevEnd - fixed[i].start;
  fixed[i].start = prevEnd;
  fixed[i].end = Math.max(fixed[i].end, prevEnd) + shift * 0;
  fixed[i].t = fixed[i].t.map(([s, e]) => [+(s + shift).toFixed(3), +(e + shift).toFixed(3)]);
  fixed[i].end = fixed[i].t[fixed[i].t.length - 1][1];
}
for (let i = 0; i < fixed.length; i++) {
  const line = fixed[i];
  for (let k = 0; k < line.t.length; k++) {
    if (line.t[k][0] < line.start) line.t[k][0] = line.start;
    if (line.t[k][1] > line.end) line.t[k][1] = line.end;
    if (line.t[k][1] < line.t[k][0]) line.t[k][1] = line.t[k][0];
    if (k > 0 && line.t[k][0] < line.t[k - 1][1]) line.t[k][0] = line.t[k - 1][1];
  }
  line.start = line.t[0][0];
  line.end = line.t[line.t.length - 1][1];
}
for (let i = 1; i < fixed.length; i++) {
  if (fixed[i].start < fixed[i - 1].end) console.log(`⚠ 第 ${i + 1} 句與上一句重疊：${fixed[i].start} < ${fixed[i - 1].end}`);
}

fs.writeFileSync(path.join(WORK, 'fill-fixed.json'), JSON.stringify({
  song: fill.song,
  note: '逐字填色時間軸：[開始, 唱完]。整首對齊後再逐句開視窗重跑 whisper-cli（large-v3-turbo, DTW）校正，見 README.md。',
  lines: fixed,
}, null, 1) + '\n');
console.log(`\n${fixed.length} 句 → .zwork/c3bu/fill-fixed.json`);
