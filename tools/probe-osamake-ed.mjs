#!/usr/bin/env node
// 「戦略的で予測不能なラブコメディのエンディング曲」（osamake-ed）的逐字時間戳。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large.v3-turbo，DTW token 時間），
// 再不帶提示詞跑一次作為交叉核對，最後輸出 faster-whisper 格式的 asr.json。
//
// 輸入： audio/osamake-ed.mp3
//        assets/ref/osamake/ed-lyrics-ja.txt（歌詞提示詞）
// 輸出： .zwork/osamake-ed/cli-prompt.json  whisper-cli 原始輸出（帶提示詞）
//        .zwork/osamake-ed/cli-plain.json   whisper-cli 原始輸出（不帶提示詞）
//        .zwork/osamake-ed/asr.json         [{start,end,text,words:[{w,s,e}]}]
//        .zwork/osamake-ed/asr-plain.json   同上（不帶提示詞）
//
// 用法：node tools/probe-osamake-ed.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/osamake-ed');
const AUDIO = path.join(root, 'audio/osamake-ed.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

fs.mkdirSync(WORK, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-osamake-ed-'));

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

function writeAsr(name, words) {
  const rows = words.map(w => ({start: w.s, end: w.e, text: w.w, words: [w]}));
  fs.writeFileSync(path.join(WORK, name), JSON.stringify(rows, null, 1));
}

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/osamake/ed-lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const DURATION = 237.1;
const promptRun = run(0, DURATION, PROMPT);
fs.writeFileSync(path.join(WORK, 'cli-prompt.json'), JSON.stringify(promptRun.raw, null, 1));
writeAsr('asr-prompt.json', promptRun.words);
console.log(`帶提示詞：${promptRun.words.length} tokens`);

const plainRun = run(0, DURATION, '');
fs.writeFileSync(path.join(WORK, 'cli-plain.json'), JSON.stringify(plainRun.raw, null, 1));
writeAsr('asr-plain.json', plainRun.words);
console.log(`不帶提示詞：${plainRun.words.length} tokens`);

fs.rmSync(tmp, {recursive: true, force: true});
console.log(promptRun.words.slice(0, 80).map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
