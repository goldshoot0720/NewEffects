#!/usr/bin/env node
// 「冬がくれた予感」（ラブライブ！／BiBi）の逐語時間戳。
// にじさんじ 小清水透・倉持みると・五十嵐梨花 カバー版の音源を使う。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large.v3-turbo，DTW token 時間），
// 再把 token 轉成 tools/build-fill.py 吃得下的格式，逐字對到歌詞上。
//
// 輸入： .zwork/fuyu/source.mp3
// 輸出： .zwork/fuyu/cli.json      whisper-cli 的原始輸出（帶提示詞）
//        .zwork/fuyu/asr.json      faster-whisper 格式的詞級時間戳
//        .zwork/fuyu/cli-plain.json  整首不帶提示詞的輸出（交叉核對用）
//        .zwork/fuyu/asr-plain.json
//
// 用法：node tools/probe-fuyu.mjs [--plain]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/fuyu');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const END = 333.2;
const withPlain = process.argv.includes('--plain');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-fuyu-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}${prompt ? 'p' : ''}`);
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
const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const a = run(0, END, PROMPT);
const dump = (words) => words.map(w => ({start: w.s, end: w.e, text: w.w, words: [w]}));
fs.writeFileSync(path.join(WORK, 'cli.json'), JSON.stringify(a.raw, null, 1));
fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(dump(a.words), null, 1));
console.log(`→ .zwork/fuyu/asr.json（${a.words.length} tokens）`);
console.log(a.words.slice(0, 60).map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));

if (withPlain) {
  const b = run(0, END, null);
  fs.writeFileSync(path.join(WORK, 'cli-plain.json'), JSON.stringify(b.raw, null, 1));
  fs.writeFileSync(path.join(WORK, 'asr-plain.json'), JSON.stringify(dump(b.words), null, 1));
  console.log(`→ .zwork/fuyu/asr-plain.json（${b.words.length} tokens）`);
}
fs.rmSync(tmp, {recursive: true, force: true});
