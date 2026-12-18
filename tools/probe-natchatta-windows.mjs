#!/usr/bin/env node
// 針對整首跑一次時 whisper 聽錯或漏掉的段落，用小視窗帶歌詞提示詞重跑。
//
// 用途：「なっちゃった！」整首 ASR 把「ズッキューン！」與 (ふれっふれっ！…) 的合聲
// 聽成了別的字或整段漏掉，所以把這些位置切窗再跑一次核對。
//
// 用法：node tools/probe-natchatta-windows.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/natchatta');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

// [起, 訖, 提示詞, 標籤]
const WINDOWS = [
  [33.0, 36.2, '「ズッキューン！」急加速しちゃった！？鼓動のビート', 'ズッキューン1'],
  [55.6, 57.6, 'ふれっふれっ！ちゃちゃちゃ！おせおせ！ちゃちゃちゃ！', 'ふれっちゃちゃ1'],
  [77.6, 79.6, 'ふれっふれっ！いけいけ！Whoo！', 'ふれっいけいけ1'],
  [85.6, 88.4, 'pa pa pa I love you', 'pa pa pa'],
  [104.4, 106.4, '「ズッキューン！」思い出すたびにソワソワしちゃう', 'ズッキューン2'],
  [149.0, 151.2, 'ふれっふれっ！いけいけ！Whoo！', 'ふれっいけいけ2'],
  [172.9, 174.6, 'ふれっふれっ！ちゃちゃちゃ！おせおせ！ちゃちゃちゃ！', 'ふれっちゃちゃ2'],
  [200.2, 201.9, 'ふれっふれっ！いけいけ！Whoo！', 'ふれっいけいけ3'],
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-win-'));
const out = {};

for (const [from, to, prompt, label] of WINDOWS) {
  const wav = path.join(tmp, `${label}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const o = path.join(tmp, label);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                       '-t', '16', '-of', o, '--prompt', prompt], {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(o + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const ofs = t.offsets || {};
      words.push({w, s: +(from + (ofs.from || 0) / 1000).toFixed(3), e: +(from + (ofs.to || 0) / 1000).toFixed(3)});
    }
  }
  out[label] = {from, to, words};
  console.log(`=== ${label} [${from}, ${to}]`);
  console.log(words.map(w => `${w.s.toFixed(2)}-${w.e.toFixed(2)}${w.w}`).join(' '));
}

fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'windows.json'), JSON.stringify(out, null, 1));
console.log('→ .zwork/natchatta/windows.json');
