#!/usr/bin/env node
// 用英文模式再跑一次副歌，數清楚到底唱了幾聲 "Pure"。
//
// 副歌是英文和聲「Pure! Pure! Pure! Pure parade! / Pure! Pure! Pure!」，
// 日文提示詞時 whisper 整段幻聽；這裡改成 -l en 加英文提示詞，
// 讓 whisper 以英文的音素去對，能數出幾個 Pure 與各自的時間。
//
// 輸入： .zwork/purepareedo/source.mp3
// 輸出： .zwork/purepareedo/chorus-en.json
//
// 用法：node tools/probe-purepareedo-chorus-en.mjs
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

const PROMPT = 'Pure! Pure! Pure! Pure! Pure! Pure! Pure parade! Pure! Pure! Pure!';
const RANGES = [[12.5, 25.5], [79.5, 93.0]];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-purepareedo-en-'));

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

const windows = [];
for (const [from, to] of RANGES) {
  const words = run(from, to);
  console.log(`  ${from}-${to}s（英文模式）`);
  console.log('    ' + words.map(x => `${x.w}@${x.s.toFixed(2)}`).join(' '));
  windows.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'chorus-en.json'), JSON.stringify(windows, null, 1));
console.log(`→ .zwork/purepareedo/chorus-en.json（${windows.length} 個視窗）`);
