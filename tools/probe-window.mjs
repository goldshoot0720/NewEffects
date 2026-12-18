#!/usr/bin/env node
// 以視窗＋歌詞提示詞跑 whisper-cli，取回該視窗內的逐字 token 時間。
//
// 用法：node tools/probe-window.mjs <from> <to> <prompt 檔案或字串> [輸出 JSON]
// 輸出：[{w,s,e}]（s/e 為整首音訊的絕對秒數）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const AUDIO = process.env.PROBE_AUDIO || path.join(root, 'audio/thankful.mp3');

const from = Number(process.argv[2]);
const to = Number(process.argv[3]);
let prompt = process.argv[4] || '';
if (prompt && fs.existsSync(prompt)) prompt = fs.readFileSync(prompt, 'utf8');
prompt = prompt.replace(/\s+/g, ' ').trim();

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-window-'));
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
    if (!w || w.startsWith('_')) continue;
    const o = t.offsets || {};
    words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(3), e: +(from + (o.to || 0) / 1000).toFixed(3)});
  }
}
const dest = process.argv[5] || path.join(root, `.zwork/egatae/win-${from}-${to}.json`);
fs.mkdirSync(path.dirname(dest), {recursive: true});
fs.writeFileSync(dest, JSON.stringify(words, null, 1));
console.log(`→ ${dest}（${words.length} tokens）`);
console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
