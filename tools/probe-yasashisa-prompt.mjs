#!/usr/bin/env node
// 「優しさの理由」（ChouCho／TVアニメ「氷菓」OP1）帶歌詞提示詞的視窗重跑。
//
// 不帶提示詞時，whisper 把開場前奏整段幻聽成「作詞・作曲・編曲 初音ミク」，
// 第一句「退屈な窓辺に吹き込む風に」整句沒認出來；帶上歌詞提示詞後，
// 開場與幾處和聲才轉得出原文。
//
// 輸入： .zwork/yasashisa/source.mp3
//       assets/ref/kotenbu/yasashisa-ja.txt（歌詞提示詞）
// 輸出： .zwork/yasashisa/prompt-multi.json   帶提示詞的視窗 token
//
// 用法：node tools/probe-yasashisa-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/yasashisa');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/kotenbu/yasashisa-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[?？]/g, ' ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-yasashisa-prompt-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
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

// 開場前奏（第一句在 7 秒附近）、第一段副歌與第二段副歌、結尾。
const RANGES = [[0, 30], [60, 95], [115, 150], [190, 240]];
const file = path.join(WORK, 'prompt-multi.json');
const windows = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
for (const [from, to] of RANGES) {
  const words = run(from, to);
  windows.push({from, to, words});
  console.log(`  ${from}-${to}s（提示詞） → ${words.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
windows.sort((a, b) => a.from - b.from);
fs.writeFileSync(file, JSON.stringify(windows, null, 1));
console.log(`→ ${path.relative(root, file)}（${windows.length} 個視窗）`);
