#!/usr/bin/env node
// 「魔法戦隊マジレンジャー」（岩崎貴文／初瀬川岬 カバー）的逐語時間戳，以 whisper-cli 取出。
//
// 整首一次寫完會在同一旋律反覆的地方（副歌出現三次）把句子配錯位置，
// 所以按段落切窗：每窗用該段落的歌詞當提示詞，whisper 才會照著唱出來的字認。
// DTW 的 token 時間戳直接取出（比詞級時間戳可靠），一窗一段寫進 asr-ja.json。
//
// 輸入：
//   .zwork/magiranger/source.mp3
//   assets/ref/magiranger/lyrics-ja.txt
// 輸出：
//   assets/ref/magiranger/asr-ja.json   {note, chunks:[{from,to,lines,words:[{w,s,e}]}]}
//
// 用法：node tools/probe-magiranger.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/magiranger');
const AUDIO = path.join(root, '.zwork/magiranger/source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-magiranger-'));
const lyrics = fs.readFileSync(path.join(REF, 'lyrics-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());

// 每個時間窗涵蓋的句子（1-based）。窗與窗之間留一點重疊，避免切掉句頭。
const CHUNKS = [
  {from: 22.0, to: 40.0, lines: [1, 2, 3, 4]},
  {from: 39.5, to: 65.0, lines: [5, 6, 7, 8]},
  {from: 63.0, to: 79.5, lines: [9, 10, 11]},
  {from: 78.0, to: 110.0, lines: [12, 13, 14, 15, 16, 17, 18, 19]},
  {from: 110.0, to: 134.0, lines: [20, 21, 22, 23]},
  {from: 133.0, to: 149.0, lines: [24, 25, 26]},
  {from: 148.0, to: 181.0, lines: [27, 28, 29, 30, 31, 32, 33, 34]},
  {from: 196.0, to: 231.0, lines: [35, 36]},
  {from: 228.0, to: 261.0, lines: [37, 38, 39, 40, 41, 42, 43]},
  {from: 257.0, to: 286.0, lines: [44, 45, 46, 47, 48]},
];

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_')) continue;      // _BEG_ / _TT_* 是標記，不是詞
      const o = t.offsets || {};
      words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(3), e: +(from + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  return words;
}

const chunks = [];
for (const c of CHUNKS) {
  const prompt = c.lines.map(i => lyrics[i - 1]).join(' ').replace(/　/g, ' ');
  const words = run(c.from, c.to, prompt);
  chunks.push({from: c.from, to: c.to, lines: c.lines, words});
  console.log(`${c.from}-${c.to}  ${c.lines.length} 句  ${words.length} tokens  ${words.map(w => w.w).join(' ')}`);
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(REF, 'asr-ja.json'), JSON.stringify({
  note: 'whisper-cli large.v3.turbo（DTW token）：依段落開窗、以該段歌詞為提示詞取回逐字時間戳',
  chunks,
}, null, 1) + '\n');
console.log(`→ assets/ref/magiranger/asr-ja.json（${chunks.length} 段）`);
