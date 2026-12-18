#!/usr/bin/env node
// 「舞台少女心得」的切窗探測：整首一次跑的 whisper-cli 在前奏與間奏處會把
// 提示詞的開頭攤在器樂上（token 時間被拉長），所以用切窗重跑交叉核對。
//
// 用法：node tools/probe-shoujo-windows.mjs
// 輸入： .zwork/shoujo/windows.json  [{from,to,prompt}]
// 輸出： .zwork/shoujo/windows/<label>.json
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/shoujo');
const AUDIO = path.join(WORK, 'source.mp3');
const OUT = path.join(WORK, 'windows');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

fs.mkdirSync(OUT, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-shoujo-win-'));

function run(label, from, to, prompt) {
  const wav = path.join(tmp, `w${label}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${label}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                '-t', '8', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(3), e: +(from + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  fs.writeFileSync(path.join(OUT, `${label}.json`), JSON.stringify(words, null, 1));
  console.log(`\n=== ${label} (${from}–${to}) ===`);
  console.log(words.map(w => `${w.s.toFixed(2)}-${w.e.toFixed(2)} ${w.w}`).join(' | '));
}

const windows = JSON.parse(fs.readFileSync(path.join(WORK, 'windows.json'), 'utf8'));
for (const w of windows) run(w.label, w.from, w.to, w.prompt || '');
fs.rmSync(tmp, {recursive: true, force: true});
