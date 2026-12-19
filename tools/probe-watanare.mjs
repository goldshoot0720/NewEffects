#!/usr/bin/env node
// 「ムリムリ進化論」（ナナヲアカリ／わたなれTVアニメOP）的逐字時間戳，用 whisper-cli 取出。
//
// 先整首帶歌詞提示詞轉錄一次，取段落邊界與 token 時間；
// 再把整首的 token 串存成 asr-ja.json，給逐句對齊與填色用。
//
// 輸入：
//   audio/flirtflirt.mp3
// 輸出：
//   assets/ref/watanare/asr-ja.json    {note, words:[{w,s,e}]}
//   assets/ref/watanare/segments.json  whisper 段落邊界
//
// 用法：node tools/probe-watanare.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/watanare');
const AUDIO = path.join(root, 'audio/flirtflirt.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-watanare-'));
const lyrics = fs.readFileSync(path.join(REF, 'lyrics-ja.txt'), 'utf8')
  .split(/\r?\n/).filter(l => l.trim()).join(' ');

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
    '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  return JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
}

const j = run(0, 200, lyrics);
const words = [];
const segments = [];
for (const seg of j.transcription || []) {
  const segWords = [];
  for (const t of seg.tokens || []) {
    const w = (t.text || '').trim();
    if (!w || w.startsWith('[_')) continue;
    const o = t.offsets || {};
    if (o.from == null) continue;
    const item = {w, s: +(from0(o.from)).toFixed(3), e: +(from0(o.to)).toFixed(3)};
    words.push(item);
    segWords.push(item);
  }
  if (!segWords.length) continue;
  segments.push({
    start: segWords[0].s,
    end: segWords[segWords.length - 1].e,
    text: segWords.map(x => x.w).join(''),
  });
}
function from0(ms) { return ms / 1000; }

fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(REF, 'asr-ja.json'), JSON.stringify({
  note: 'whisper-cli large.v3.turbo（DTW token）：整首帶歌詞提示詞；逐字時間戳',
  words,
}, null, 1) + '\n');
fs.writeFileSync(path.join(REF, 'segments.json'), JSON.stringify(segments, null, 1) + '\n');
console.log(`→ assets/ref/watanare/asr-ja.json（${words.length} tokens，${segments.length} 段）`);
segments.forEach((s, i) => console.log(`${String(i).padStart(2)} ${s.start.toFixed(2)}-${s.end.toFixed(2)} ${s.text}`));
