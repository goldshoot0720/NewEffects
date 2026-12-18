#!/usr/bin/env node
// 「帰ろう」（藤井風／道明寺ここあ翻唱）的逐字時間戳。
//
// 整首一次跑 whisper-cli 時，開頭 29 秒被幻聽成「あなたは夕日に溶けて／わたしは夜明けに消えて」
// 的無限重複迴圈，之後整首歌的對齊全部偏掉（build-fill 會把第一句配到 25 秒處）。
// 改成每 16 秒開一個視窗、視窗互相重疊 6 秒，各段只取核心區避免接縫重複，
// 再把各視窗的 token 合併成一條時間軸。
//
// 輸入： .zwork/kaerou/source.mp3
// 輸出： .zwork/kaerou/asr-chunks.json   {note, words:[{w,s,e}]}
//
// 用法：node tools/probe-kaerou-chunks.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/kaerou');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const CHUNK = 16, OVERLAP = 6, EDGE = 3;
const LIMIT = 285.0;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-kaerou-chunks-'));

// 歌詞提示詞：讓 whisper 知道這一段唱的是什麼，減少幻聽。
const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
    '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np',
    '-dtw', 'large.v3.turbo', '-of', out, '--prompt', PROMPT],
    {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('[_')) continue;
      const o = t.offsets || {};
      if (o.from == null || o.to == null) continue;
      words.push({w, s: +(from + o.from / 1000).toFixed(3), e: +(from + o.to / 1000).toFixed(3)});
    }
  }
  return words;
}

const words = [];
for (let start = 0; start < LIMIT; start += CHUNK - OVERLAP) {
  const end = Math.min(start + CHUNK, LIMIT);
  const lo = start + (start > 0 ? EDGE : 0);
  const hi = end - (end < LIMIT ? EDGE : 0);
  const got = run(start, end).filter(w => w.e > lo && w.s < hi);
  words.push(...got);
  console.log(`  ${start}-${end}s → ${got.length} tokens: ${got.map(w => w.w).join(' ')}`);
}
fs.rmSync(tmp, {recursive: true, force: true});
words.sort((a, b) => a.s - b.s);

fs.writeFileSync(path.join(WORK, 'asr-chunks.json'),
  JSON.stringify({note: 'chunked probe, 16s window / 6s overlap / 3s edge', words}, null, 1));
console.log(`→ .zwork/kaerou/asr-chunks.json（${words.length} tokens）`);
