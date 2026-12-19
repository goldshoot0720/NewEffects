#!/usr/bin/env node
// Base Ball Bear「changes」（図書館戦争 ED）の逐語時間戳を whisper-cli で取り出す。
//
// 曲は 307 秒。全体を一巡で書かせると同じ旋律を繰り返す場所で入れ替わるので、
// まず全体を通しで採り、歌声の入り・概形を確かめてから、
// 必要なら .zwork/changes/windows.json の各窓（from/to/prompt）で再採りする。
//
// 入力：
//   audio/changes.mp3
// 出力：
//   .zwork/changes/cli-whole.json      全体通しの生出力
//   assets/ref/toshokan/asr-ja.json     {note, words:[{w,s,e}]}
//
// 用法：node tools/probe-changes.mjs [--windows]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/toshokan');
const WORK = path.join(root, '.zwork/changes');
const AUDIO = path.join(root, 'audio/changes.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

fs.mkdirSync(WORK, {recursive: true});
fs.mkdirSync(REF, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-changes-'));

function run(from, to, prompt, tag) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${tag}${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('[') || w.startsWith('_')) continue;
      const o = t.offsets || {};
      if (o.from == null || o.to == null || o.to < o.from) continue;
      words.push({w, s: +(from + o.from / 1000).toFixed(3), e: +(from + o.to / 1000).toFixed(3)});
    }
  }
  return {words, raw: j};
}

const useWindows = process.argv.includes('--windows');
const merge = process.argv.includes('--merge');
let words = [];
if (useWindows) {
  const spec = JSON.parse(fs.readFileSync(path.join(WORK, 'windows.json'), 'utf8'));
  const fresh = [];
  for (const w of spec) {
    const r = run(w.from, w.to, w.prompt || '', 'w');
    fresh.push(...r.words);
    fs.writeFileSync(path.join(WORK, `cli-window-${w.from}.json`), JSON.stringify(r.raw, null, 1));
  }
  fresh.sort((a, b) => a.s - b.s);
  if (merge) {
    // 逐窗覆蓋：保留整首通採的結果，只把窗內的 token 換成帶提示詞的版本。
    const base = JSON.parse(fs.readFileSync(path.join(REF, 'asr-ja.json'), 'utf8')).words;
    const kept = base.filter(w => !spec.some(s => w.s >= s.from && w.s < s.to));
    words = [...kept, ...fresh].sort((a, b) => a.s - b.s);
  } else {
    words = fresh;
  }
} else {
  const r = run(0, 307.3, '', 'whole');
  words = r.words;
  fs.writeFileSync(path.join(WORK, 'cli-whole.json'), JSON.stringify(r.raw, null, 1));
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(REF, 'asr-ja.json'), JSON.stringify({
  note: useWindows
    ? 'whisper-cli large.v3.turbo（DTW token）：逐窗帶歌詞提示詞'
    : 'whisper-cli large.v3.turbo（DTW token）：整首通採；逐字時間戳',
  words,
}, null, 1) + '\n');
console.log(`→ assets/ref/toshokan/asr-ja.json（${words.length} tokens）`);
for (const w of words) console.log(`${w.s.toFixed(2).padStart(7)} ${w.e.toFixed(2).padStart(7)} ${w.w}`);
