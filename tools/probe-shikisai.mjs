#!/usr/bin/env node
// 「色彩」（yama／SPY×FAMILY 第2クールED）の逐字時間戳：多窗共識。
//
// whisper-cli 的 DTW 時間戳會隨視窗起點漂移：同一句在 20 秒窗與 28 秒窗裡，
// 中間幾個字的時間會差到一秒以上（實測「実は奇跡のような毎日を」裡的「な」
// 在 20 秒窗是 31.6 秒、28 秒窗是 34.5 秒、29 秒窗是 34.9 秒）。
//
// 這裡改成每 5 秒開一個 30 秒視窗，把每個視窗各自對到歌詞上，再對同一個字
// 取所有視窗的中位數；單一視窗的漂移就會被平均掉。視窗長度必須 ≥30 秒，
// 否則開頭的器樂段落會被吞掉（20 秒窗會把 1.52 秒就開始唱的「じっと機微を
// 見逃さないで」標成 4.0 秒）。
//
// 輸入： audio/shikisai.mp3
// 輸出： .zwork/shikisai/asr-multi.json   每個視窗各自的 token
//
// 用法：node tools/probe-shikisai.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/shikisai');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const TOTAL = 195.3;
const CHUNK = 30, STEP = 5, EDGE = 5;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-shikisai-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', out],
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
console.log(`→ .zwork/shikisai/asr-multi.json（${all.length} 個視窗）`);
