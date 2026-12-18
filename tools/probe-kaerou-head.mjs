#!/usr/bin/env node
// 開頭局部重跑：分段探測時，前 16 秒的視窗只辨出「あ なた は 夕 日」五個 token，
// DTW 把「に 溶 けて」往後推，導致第一句的時間窗被拉長到 17 秒。
//
// 改成 8 秒視窗、且提示詞只給「該處應有的歌詞」（不是整首歌詞），
// 讓 whisper 在這 30 秒裡有明確的對照。
//
// 輸入： .zwork/kaerou/source.mp3
// 輸出： .zwork/kaerou/asr-head.json   {words:[{w,s,e}]}
//
// 用法：node tools/probe-kaerou-head.mjs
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-kaerou-head-'));

// [起, 訖, 該處應有的歌詞, 核心區前後各扣幾秒]
const WINDOWS = [
  [0, 12, 'あなたは夕日に溶けて わたしは夜明けに消えて', 1.5],
  [8, 20, 'あなたは夕日に溶けて わたしは夜明けに消えて もう二度と 交わらないのなら', 1.5],
  [16, 28, 'わたしは夜明けに消えて もう二度と 交わらないのなら それが運命だね', 1.5],
  [24, 36, 'もう二度と 交わらないのなら それが運命だね あなたは灯ともして', 1.5],
];

const out = [];
for (const [from, to, prompt, edge] of WINDOWS) {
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
      if (!w || w.startsWith('[_')) continue;
      const o = t.offsets || {};
      if (o.from == null || o.to == null) continue;
      const s = +(from + o.from / 1000).toFixed(3);
      const e = +(from + o.to / 1000).toFixed(3);
      if (e <= from + edge || s >= to - edge) continue;
      words.push({w, s, e});
    }
  }
  out.push(...words);
  console.log(`  ${from}-${to}s → ${words.length} tokens: ${words.map(w => `${w.w}@${w.s.toFixed(2)}`).join(' ')}`);
}
fs.rmSync(tmp, {recursive: true, force: true});
out.sort((a, b) => a.s - b.s);

fs.writeFileSync(path.join(WORK, 'asr-head.json'), JSON.stringify({words: out}, null, 1));
console.log('→ .zwork/kaerou/asr-head.json');
