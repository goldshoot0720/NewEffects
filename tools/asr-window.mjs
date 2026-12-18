#!/usr/bin/env node
// 對音訊的某個時間窗跑 whisper-cli（large.v3-turbo，DTW token 時間），印出逐字時間。
//
// 用法：node tools/asr-window.mjs <音檔> <起> <訖> [提示詞] [輸出JSON]
//   提示詞留空就是完全不帶提示詞；帶提示詞時用來確認某一句到底唱了什麼。
//   給了輸出 JSON 路徑，就順便把 token 存成 faster-whisper 格式（給合併工具用）。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [audio, fromArg, toArg, prompt, jsonOut] = process.argv.slice(2);
const from = Number(fromArg);
const to = Number(toArg);
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'asr-window-'));
const wav = path.join(tmp, 'w.wav');
execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                      '-i', audio, '-ac', '1', '-ar', '16000', wav]);
const out = path.join(tmp, 'o');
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
    words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(2), e: +(from + (o.to || 0) / 1000).toFixed(2)});
  }
}
fs.rmSync(tmp, {recursive: true, force: true});
if (jsonOut) {
  fs.writeFileSync(jsonOut, JSON.stringify(words.map(w => ({
    start: w.s, end: w.e, text: w.w, words: [w],
  })), null, 1));
  console.log(`→ ${jsonOut}`);
}
console.log(words.map(x => `${x.s.toFixed(2)}-${x.e.toFixed(2)}${x.w}`).join(' | '));
