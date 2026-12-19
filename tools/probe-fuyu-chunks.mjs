#!/usr/bin/env node
// 「冬がくれた予感」の逐語時間戳：整首分成視窗轉錄，避免整首一次跑時的幻聽迴圈。
//
// 整首一次轉錄時，前 60 秒卡在「作詞／作曲／編曲／初音ミク」的無限幻聽迴圈，
// 62 秒之後才正常對到歌詞。改成每 12 秒開一個視窗、視窗互相重疊 4 秒，
// 各段只取核心區（前後各扣 2 秒）避免接縫重複，之後合併成一條 token 序列。
//
// 輸入： .zwork/fuyu/source.mp3
// 輸出： .zwork/fuyu/asr-chunks.json   {note, words:[{w,s,e}]}
//
// 用法：node tools/probe-fuyu-chunks.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/fuyu');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const CHUNK = 12, OVERLAP = 4, EDGE = 2;
const LIMIT = 333.2;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-fuyu-chunks-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
    '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np',
    '-dtw', 'large.v3.turbo', '-of', out], {stdio: ['ignore', 'ignore', 'pipe']});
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

fs.writeFileSync(path.join(WORK, 'asr-chunks.json'), JSON.stringify({
  note: 'whisper-cli large.v3-turbo（DTW token）：每 12 秒開視窗逐段轉錄；逐字時間戳',
  words,
}, null, 1) + '\n');
console.log(`→ .zwork/fuyu/asr-chunks.json（${words.length} tokens）`);
