#!/usr/bin/env node
// 「ヒトリゴト」的逐字時間軸要準，30 秒的視窗在間奏與樂句交界處會漂。
// 這裡改用 12 秒視窗、6 秒步進重跑整首，DTW 的對齊會準很多。
//
// 輸入： .zwork/hitorigoto/source.mp3
// 輸出： .zwork/hitorigoto/fine-multi.json      不帶提示詞
//        .zwork/hitorigoto/fine-prompt-multi.json 帶歌詞提示詞
//
// 用法：node tools/probe-hitorigoto-fine.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/hitorigoto');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/eromanga/hitorigoto-lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const TOTAL = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration',
                                            '-of', 'csv=p=0', AUDIO]).toString().trim());
const CHUNK = 12, STEP = 6;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-hitorigoto-fine-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                'large.v3.turbo', '-t', '8', '-of', out];
  if (prompt) args.push('--prompt', PROMPT);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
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

function sweep(withPrompt, outFile) {
  const windows = [];
  for (let start = 0; start < TOTAL; start += STEP) {
    const to = Math.min(TOTAL, start + CHUNK);
    const words = run(start, to, withPrompt);
    console.log(`  ${start}-${to.toFixed(1)}s${withPrompt ? '（提示詞）' : ''} → ${words.length} tokens`);
    windows.push({from: start, to, words});
  }
  fs.writeFileSync(path.join(WORK, outFile), JSON.stringify(windows, null, 1));
}

sweep(false, 'fine-multi.json');
sweep(true, 'fine-prompt-multi.json');
fs.rmSync(tmp, {recursive: true, force: true});
console.log(`→ .zwork/hitorigoto/fine-multi.json / fine-prompt-multi.json`);
