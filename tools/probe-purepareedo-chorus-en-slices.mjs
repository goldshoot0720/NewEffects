#!/usr/bin/env node
// 副歌是英文和聲，用多個小視窗在英文模式下重跑，數清楚每一處「Pure!」的時間。
//
// 整段一次跑時 whisper 會失準（第一段副歌甚至幻聽成 "I love you"），
// 所以切成數個重疊視窗各聽一次，再依時間合併；重複出現的 Pure 只留一次。
//
// 輸入： .zwork/purepareedo/source.mp3
// 輸出： .zwork/purepareedo/chorus-en-slices.json
//
// 用法：node tools/probe-purepareedo-chorus-en-slices.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/purepareedo');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const PROMPT = 'Pure! Pure! Pure! Pure parade! Pure! Pure! Pure!';
const RANGES = [
  [12.5, 16.5], [15.0, 19.0], [17.5, 21.5], [20.0, 25.5],
  [79.5, 83.5], [82.0, 86.0], [84.5, 88.5], [87.0, 93.0],
  [89.5, 93.5], [90.0, 93.6],
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-purepareedo-en-slices-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'en', '-ojf', '-np', '-dtw',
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

const slices = [];
for (const [from, to] of RANGES) {
  const words = run(from, to);
  console.log(`  ${from}-${to}s → ${words.map(x => `${x.w}@${x.s.toFixed(2)}`).join(' ')}`);
  slices.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'chorus-en-slices.json'), JSON.stringify(slices, null, 1));
console.log(`→ .zwork/purepareedo/chorus-en-slices.json（${slices.length} 個視窗）`);
