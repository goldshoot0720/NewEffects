#!/usr/bin/env node
// 「ダイヤモンドハッピー」（アイカツ！／STAR☆ANIS × 蓮ノ空女学院スクールアイドルクラブ）
// 的逐字時間戳：用 whisper-cli 分段轉錄，避免整首一次跑時的迴圈幻聽。
//
// 整首一次轉錄時，231 秒之後 whisper 卡在副歌的「夢は宇宙じゃなくて心の力があるさ」
// 無限重複，且第一句「上を向けば太陽キラリ」整句被壓在同一個時間點。
// 改成每 20 秒開一個視窗、視窗互相重疊 5 秒，每段帶整首歌詞提示詞，
// 各段只取「核心區」（前後各扣 2.5 秒）避免接縫重複，之後合併成一條 token 序列。
//
// 輸入： .zwork/diamond/source.mp3
// 輸出： .zwork/diamond/asr.json    faster-whisper 格式的詞級時間戳
//
// 用法：node tools/probe-diamond-chunks.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/diamond');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const CHUNK = 20, OVERLAP = 5, EDGE = 2.5;
const DURATION = 274.02;
const prompt = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .split(/\r?\n/).filter(l => l.trim()).join(' ');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-diamond-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
    '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np',
    '-dtw', 'large.v3.turbo', '--prompt', prompt, '-of', out], {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('[_')) continue;
      const o = t.offsets || {};
      if (o.from == null || o.to == null) continue;
      words.push({w, s: +(from + o.from / 1000).toFixed(3), e: +(from + o.to / 1000).toFixed(3)});
    }
  }
  return words;
}

const words = [];
for (let start = 0; start < DURATION; start += CHUNK - OVERLAP) {
  const end = Math.min(start + CHUNK, DURATION);
  const lo = start + (start > 0 ? EDGE : 0);
  const hi = end - (end < DURATION ? EDGE : 0);
  const got = run(start, end).filter(w => w.e > lo && w.s < hi);
  words.push(...got);
  console.log(`  ${start.toFixed(0)}-${end.toFixed(0)}s → ${got.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
words.sort((a, b) => a.s - b.s);

fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(
  words.map(w => ({start: w.s, end: w.e, text: w.w, words: [w]})), null, 1) + '\n');
console.log(`→ .zwork/diamond/asr.json（${words.length} tokens）`);
