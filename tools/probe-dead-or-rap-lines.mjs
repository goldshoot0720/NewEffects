#!/usr/bin/env node
// 「DEAD or RAP!!!」的逐句對齊轉寫：把每一句的歌詞當成 whisper 的初始提示，
// 讓模型在聽不清楚的饒舌段落也用正確的漢字轉寫，token 時間才對得上歌詞。
//
// 每一句單獨切一個視窗（前後留 0.3 秒餘裕），跑 whisper-cli（large.v3-turbo，DTW token 時間）。
//
// 輸入： .zwork/dead-or-rap/source.mp3、assets/ref/zls/dead-or-rap-ja.txt
// 輸出： .zwork/dead-or-rap/line-<i>.json   {i, from, to, words:[{w,s,e}]}
//
// 用法：node tools/probe-dead-or-rap-lines.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/dead-or-rap');
const REF = path.join(root, 'assets/ref/zls');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 145.03;

// 時間窗：跟 tools/build-dead-or-rap-subtitles.mjs 相同，逐句對過音訊。
const WINDOWS = [
  [0.40, 5.25], [5.45, 10.00], [10.15, 12.95], [13.00, 18.20], [18.25, 23.15],
  [23.15, 28.50], [28.55, 34.30], [40.00, 43.00], [43.00, 46.10], [46.05, 49.30],
  [49.30, 52.05], [62.00, 66.95], [67.00, 71.95], [72.00, 75.95], [76.00, 77.95],
  [78.00, 82.20], [82.25, 84.95], [84.95, 87.50], [87.50, 91.70], [91.75, 95.00],
  [96.95, 99.05], [99.05, 102.00], [102.00, 105.25], [105.25, 112.00], [112.00, 117.00],
  [117.00, 120.85], [120.90, 124.80], [124.80, 128.60], [128.60, 132.20], [132.20, 133.60],
];

const lyrics = fs.readFileSync(path.join(REF, 'dead-or-rap-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());
if (lyrics.length !== WINDOWS.length) throw Error(`歌詞 ${lyrics.length} 行 / 時間窗 ${WINDOWS.length} 個`);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-dead-or-rap-lines-'));

lyrics.forEach((jp, i) => {
  const [start, end] = WINDOWS[i];
  const from = Math.max(0, start - 0.30), to = Math.min(TOTAL, end + 0.50);
  const wav = path.join(tmp, `w${i}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${i}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '--prompt', jp, '-of', out],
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
  fs.writeFileSync(path.join(WORK, `line-${i}.json`), JSON.stringify({i, from, to, words}, null, 1));
  console.log(`${String(i + 1).padStart(2)} ${from.toFixed(2)}-${to.toFixed(2)} ${words.map(w => w.w).join('')}`);
});
fs.rmSync(tmp, {recursive: true, force: true});
console.log('→ .zwork/dead-or-rap/line-*.json');
