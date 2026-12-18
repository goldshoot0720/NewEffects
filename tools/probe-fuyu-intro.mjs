#!/usr/bin/env node
// 「冬がくれた予感」開頭 0–70 秒的分段轉錄。
//
// 整首一次跑 whisper-cli 時，前 60 秒卡在「作詞／作曲／編曲／初音ミク」的幻聽迴圈，
// 62 秒之後才正常對到歌詞。這裡把開頭切成 12 秒視窗（重疊 4 秒）逐段重跑，
// 各段只取核心區，之後與整首的 asr.json 合併。
//
// 用法：node tools/probe-fuyu-intro.mjs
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
const LIMIT = 70;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-fuyu-intro-'));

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

fs.writeFileSync(path.join(WORK, 'asr-intro.json'), JSON.stringify({
  note: 'whisper-cli large.v3-turbo（DTW token）：開頭分段轉錄，逐字時間戳',
  words,
}, null, 1) + '\n');
console.log(`→ .zwork/fuyu/asr-intro.json（${words.length} tokens）`);
