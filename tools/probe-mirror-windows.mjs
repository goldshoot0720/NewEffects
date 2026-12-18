#!/usr/bin/env node
// 「MIRROR」的切窗探測：對可疑的區段單獨開窗跑 whisper-cli（可選帶該段歌詞提示詞），
// 用來交叉核對整首 ASR 的幻聽、重唱、塌陷時間戳與結尾漂移。
//
// 用法：node tools/probe-mirror-windows.mjs <from> <to> [prompt|noprompt] [提示詞行範圍 a-b]
//   例：node tools/probe-mirror-windows.mjs 14 36 noprompt
//       node tools/probe-mirror-windows.mjs 14 36 prompt 4-5
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/mirror');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const [fromArg, toArg, mode = 'noprompt', lineRange] = process.argv.slice(2);
const from = Number(fromArg), to = Number(toArg);
if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) {
  console.error('用法：node tools/probe-mirror-windows.mjs <from> <to> [prompt|noprompt] [a-b]');
  process.exit(1);
}

let prompt = '';
if (mode === 'prompt') {
  const lines = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
    .split(/\r?\n/).filter(l => l.trim());
  let picked = lines;
  if (lineRange) {
    const [a, b] = lineRange.split('-').map(Number);
    picked = lines.slice(a - 1, b || a);
  }
  prompt = picked.join(' ').replace(/[()（）]/g, ' ');
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-mirror-win-'));
const wav = path.join(tmp, 'w.wav');
execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                      '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
const out = path.join(tmp, 'o');
const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
              '-t', '8', '-of', out];
if (prompt) args.push('--prompt', prompt);
execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
fs.rmSync(tmp, {recursive: true, force: true});

const words = [];
for (const seg of j.transcription || []) {
  for (const t of seg.tokens || []) {
    const w = (t.text || '').trim();
    if (!w || w.startsWith('_') || w.startsWith('[')) continue;
    const o = t.offsets || {};
    words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(2), e: +(from + (o.to || 0) / 1000).toFixed(2)});
  }
}
console.log(`window ${from}-${to} (${mode}${prompt ? ' lines ' + lineRange : ''})`);
console.log(words.map(w => `${w.s.toFixed(2)}:${w.w}(${(w.e - w.s).toFixed(2)})`).join(' '));
