#!/usr/bin/env node
// 「YES!!」（大橋彩香／TVアニメ「さばげぶっ！」OP）逐字時間戳（分段版）。
//
// 整首跑一次 whisper-cli 時，前 30 秒是純 BGM，模型會幻聽成「作詞・作曲・編曲 初音ミク」，
// 唱到第一句副歌前的三行主歌整段漏掉。因此改成兩段：
//   1. 整首照跑一次（有歌詞提示詞），拿到 40 秒以後的 token。
//   2. 前奏之後單獨切一段（14–46 秒）再跑一次，提示詞只給主歌那幾行，
//      這次 whisper 才聽得到「例えば今日のクライマックス」那三行。
// 兩段照「文字 + 時間」合併（同一個字差 0.5 秒內視為同一個，只留一次）。
//
// 輸入： .zwork/yes/source.mp3
// 輸出： .zwork/yes/chunks.json  [{start, end, text, words:[{w, s, e}]}]
//
// 用法：node tools/probe-yes-chunks.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/yes');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-yes-chunks-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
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
  return words;
}

const lyrics = fs.readFileSync(path.join(root, 'assets/ref/sabagebu/yes-ja.txt'), 'utf8')
  .split(/\r?\n/).filter(l => l.trim());
const versePrompt = lyrics.slice(0, 6).join(' ').replace(/[()（）]/g, ' ');
const fullPrompt = lyrics.join(' ').replace(/[()（）]/g, ' ');

// 1. 整首
const whole = run(0, 271, fullPrompt);
// 2. 前奏後的主歌（第一句唱到 24 秒左右）
const verse = run(14, 46, versePrompt);

console.log(`整首 ${whole.length} tokens / 前段 ${verse.length} tokens`);

// 兩段以 39.5 秒切開：前段用主歌提示詞跑的那次，之後用整首那次，
// 這樣同一句不會有兩份 token，填色時間也不會跳。
const CUT = 39.5;
const merged = [
  ...verse.filter(w => w.s < CUT),
  ...whole.filter(w => w.s >= CUT),
].sort((a, b) => a.s - b.s);

fs.writeFileSync(path.join(WORK, 'chunks.json'), JSON.stringify(merged.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/yes/chunks.json（${merged.length} tokens）`);
console.log(merged.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
