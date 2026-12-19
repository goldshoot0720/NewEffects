#!/usr/bin/env node
// 「バイバイ YESTERDAY」幾段英文（YESTERDAY／Good Good time／School School life）聽不清楚，
// 改帶歌詞提示詞重跑，讓 whisper 轉出正確的英文，DTW 才能對到正確的字。
//
// 輸入： audio/bye-bye-yesterday.mp3
// 輸出： .zwork/byby/prompt-multi.json   帶提示詞的視窗 token
//
// 用法：node tools/probe-bye-bye-yesterday-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/byby');
const AUDIO = path.join(root, 'audio/bye-bye-yesterday.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/ansatsu/bye-bye-yesterday-lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-byby-prompt-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', out, '--prompt', PROMPT],
               {stdio: ['ignore', 'ignore', 'pipe']});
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
  return words;
}

// 副歌與幾處 YESTERDAY 的段落。
const RANGES = [[46, 72], [124, 146], [146, 196], [190, 216], [211, 232]];
const file = path.join(WORK, 'prompt-multi.json');
const windows = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
for (const [from, to] of RANGES) {
  const words = run(from, to);
  windows.push({from, to, words});
  console.log(`  ${from}-${to}s（提示詞） → ${words.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
windows.sort((a, b) => a.from - b.from);
fs.writeFileSync(file, JSON.stringify(windows, null, 1));
console.log(`→ ${path.relative(root, file)}（${windows.length} 個視窗）`);
