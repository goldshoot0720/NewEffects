#!/usr/bin/env node
// 「LOVE 2000」小視窗複測：整首與帶提示詞的視窗都會把間奏誤認成歌詞，
// 這裡用幾個 12 秒的小視窗（不帶提示詞）複測語氣較難的段落。
//
// 用法：node tools/probe-love2000-narrow.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/love2000');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

// [起, 長度]　挑中間幾句複測。
const RANGES = [[42, 12], [54, 12], [164, 12], [176, 12], [246, 10]];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-love2000-narrow-'));

for (const [from, len] of RANGES) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(len),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', out],
               {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  console.log(`\n[${from}-${from + len}]`);
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      if (o.from == null || o.to == null) continue;
      console.log(`${(from + o.from / 1000).toFixed(2).padStart(7)} ${(from + o.to / 1000).toFixed(2).padStart(7)} ${w}`);
    }
  }
}
fs.rmSync(tmp, {recursive: true, force: true});
