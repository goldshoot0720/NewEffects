#!/usr/bin/env node
// 「MIRROR」（田中有紀／TVアニメ Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。 ED）
// 的逐語時間戳。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large.v3-turbo，DTW token 時間），
// 再把 token 轉成 tools/build-fill.py 吃得下的格式，逐字對到歌詞上。
//
// 輸入： .zwork/mirror/source.mp3
// 輸出： .zwork/mirror/cli.json   whisper-cli 的原始輸出
//        .zwork/mirror/asr.json   faster-whisper 格式的詞級時間戳
//
// 用法：node tools/probe-mirror.mjs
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-mirror-'));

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
  return {words, raw: j};
}

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，開頭與副歌不容易幻聽。
//
// 提示詞若從第一句開始，whisper 會在開場把第一句重唱一次（幻聽）。
// 用 startLine 從第 N 句開始給提示詞，開場就不會被提示詞帶走；
// 這首歌用 startLine=5（第二段開始）時整首都乾淨。
const startLine = Number(process.argv[2] || 1);
const outName = process.argv[3] || 'asr.json';
const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .split('\n')
  .slice(startLine - 1)
  .join(' ')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const {words, raw} = run(0, 225.6, PROMPT);
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'cli.json'), JSON.stringify(raw, null, 1));
fs.writeFileSync(path.join(WORK, outName), JSON.stringify(words.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/mirror/${outName}（${words.length} tokens）`);
console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
