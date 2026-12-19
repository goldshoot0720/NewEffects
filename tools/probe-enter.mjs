#!/usr/bin/env node
// 「Enter」（零 L.E.I／TVアニメ『Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。』第1期OP）の逐語時間戳。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large.v3-turbo，DTW token 時間），
// 再把 token 轉成 tools/build-fill.py 吃得下的格式，逐字對到歌詞上。
// 這首是日英饒舌，語言用 auto 讓模型自己判斷。
//
// 輸入： .zwork/enter/source.mp3
// 輸出： .zwork/enter/cli.json   whisper-cli 的原始輸出
//        .zwork/enter/asr.json   faster-whisper 格式的詞級時間戳
//
// 用法：
//   node tools/probe-enter.mjs                     整首一次
//   node tools/probe-enter.mjs <from> <to> [prompt|noprompt]
//     切窗重跑，輸出 .zwork/enter/win-<from>-<to>[n|p].json
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/enter');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const DURATION = 180.0;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-enter-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'auto', '-ojf', '-np', '-dtw', 'large.v3.turbo',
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

const allLyrics = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8');
const promptFrom = (from, to) => allLyrics.split('\n').slice(from, to).join(' ').replace(/\n+/g, ' ').replace(/[()（）]/g, ' ');

// ---- 切窗模式 ---------------------------------------------------------------
if (process.argv.length >= 4) {
  const from = Number(process.argv[2]);
  const to = Number(process.argv[3]);
  const mode = process.argv[4] || 'noprompt';
  const prompt = mode === 'prompt' ? promptFrom(from, to) : '';
  const {words, raw} = run(from, to, prompt);
  const name = `win-${from}-${to}${mode === 'prompt' ? 'p' : 'n'}.json`;
  fs.writeFileSync(path.join(WORK, name), JSON.stringify(words.map(w => ({
    start: w.s, end: w.e, text: w.w, words: [w],
  })), null, 1));
  console.log(`→ .zwork/enter/${name}（${words.length} tokens）`);
  console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
  fs.rmSync(tmp, {recursive: true, force: true});
  process.exit(0);
}

// ---- 整首模式 ---------------------------------------------------------------
// 提示詞若從第一句開始，開場的器樂容易被提示詞帶走而幻聽成第一句。
// 這首先用不含提示詞的整首跑一次當基準，再用帶提示詞的版本交叉核對。
const {words, raw} = run(0, DURATION, process.argv[2] === 'noprompt' ? '' : promptFrom(0, 999));
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'cli.json'), JSON.stringify(raw, null, 1));
fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(words.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/enter/asr.json（${words.length} tokens）`);
console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
