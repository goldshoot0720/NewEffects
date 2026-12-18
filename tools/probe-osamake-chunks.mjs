#!/usr/bin/env node
// 局部重跑：整首跑 whisper-cli 時，有三處被模型幻聽或咬錯，
// 用「該處應有的歌詞」當提示詞再跑一次局部視窗，把結果交給
// tools/patch-osamake-asr.py 併回整首的 token 序列。
//
// 輸入： .zwork/osamake/source.mp3
// 輸出： .zwork/osamake/asr-patch.json
//        [{from, to, prompt, words:[{w,s,e}]}]
//
// 用法：node tools/probe-osamake-chunks.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/osamake');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

// [起, 訖, 該處應有的歌詞]
const WINDOWS = [
  [72, 81, 'Yes スキ キミ夢中 もしくは No キライ 未確定'],
  [148, 163, 'それぞれがきっと そうさ 不安定なまま そうさ'],
  [183, 195, '答えを求めたそんな君に とっておきの フィナーレを ほら あげるから'],
  [214, 228, 'Yes スキ キミ夢中 もしくは No キライ 未確定'],
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-osamake-chunks-'));
const out = [];

for (const [from, to, prompt] of WINDOWS) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const of = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                      '-t', '8', '-of', of, '--prompt', prompt],
               {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(of + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(3),
                     e: +(from + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  out.push({from, to, prompt, words});
  console.log(`${from}-${to}s  ${words.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-patch.json'), JSON.stringify(out, null, 1));
console.log('→ .zwork/osamake/asr-patch.json');
