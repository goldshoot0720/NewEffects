#!/usr/bin/env node
// 「雨上がりのミライ」（百瑠璃せいらん＆夢羽ヒメ＆庭咲ぴよ＆千鳥ひな）的逐字時間戳：多窗共識。
//
// whisper-cli 的 DTW 時間戳會隨視窗起點漂移，單一整首跑一次的時候還會漏掉整段英文
// （實測整首跑完只聽到「抱きつく」，「Poppin' Friends」「Poppin' Step」完全不見）。
//
// 這裡改成每 5 秒開一個 30 秒視窗、每個視窗都帶歌詞提示詞，再對同一個字
// 取所有視窗的中位數（tools/consensus-ameagari-asr.py）。
//
// 輸入： .zwork/ameagari/source.mp3
// 輸出： .zwork/ameagari/asr-multi.json   每個視窗各自的 token
//
// 用法：node tools/probe-ameagari-multi.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/ameagari');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const TOTAL = 260.95;
const CHUNK = 30, STEP = 5, EDGE = 5;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-ameagari-'));

const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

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

const windows = [];
for (let start = 0; start + CHUNK < TOTAL; start += STEP) {
  const end = start + CHUNK;
  windows.push({from: start, to: end, lo: start + (start > 0 ? EDGE : 0), hi: end - EDGE});
}
windows.push({from: TOTAL - CHUNK, to: TOTAL, lo: TOTAL - CHUNK + EDGE, hi: TOTAL});

const all = [];
for (const win of windows) {
  const got = run(win.from, win.to).filter(w => w.e > win.lo && w.s < win.hi);
  all.push({from: win.from, to: win.to, words: got});
  console.log(`  ${win.from}-${win.to}s → ${got.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/ameagari/asr-multi.json（${all.length} 個視窗）`);
