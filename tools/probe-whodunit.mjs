#!/usr/bin/env node
// 「Whodunit night?」（探偵オペラ ミルキィホームズ Alternative ONE OP ED Single ／SV TRIBE）的逐字時間戳。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large-v3-turbo，DTW token 時間），
// 再另跑一次不帶提示詞的整首，以及幾個切窗，用來交叉核對聽錯的字與漂移的段落。
//
// 輸入： audio/whodunit-night.mp3
// 輸出： .zwork/whodunit/cli*.json   whisper-cli 的原始輸出
//        .zwork/whodunit/asr*.json   轉成 faster-whisper 格式的詞級時間戳
//
// 用法：node tools/probe-whodunit.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/whodunit');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const END = 220.01;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-whodunit-'));

function run(from, to, prompt, tag) {
  const wav = path.join(tmp, `w${tag}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${tag}`);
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

function save(tag, {words, raw}) {
  fs.writeFileSync(path.join(WORK, `cli${tag}.json`), JSON.stringify(raw, null, 1));
  fs.writeFileSync(path.join(WORK, `asr${tag}.json`), JSON.stringify(words.map(w => ({
    start: w.s, end: w.e, text: w.w, words: [w],
  })), null, 1));
  return words;
}

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，開頭與副歌不容易幻聽。
const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/milky-holmes/whodunit-night-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）"“”]/g, ' ');

const WINDOWS = [
  [0, 30], [24, 60], [55, 95], [90, 130], [125, 165], [160, 200], [195, 220.01],
];

const results = {};
results.full = save('-full', run(0, END, PROMPT, 'full'));
results.noprompt = save('-noprompt', run(0, END, null, 'noprompt'));
for (const [from, to] of WINDOWS) {
  const tag = `-win${Math.round(from)}`;
  results[tag] = save(tag, run(from, to, PROMPT, `win${Math.round(from)}`));
}
fs.rmSync(tmp, {recursive: true, force: true});

console.log(`→ .zwork/whodunit/（full ${results.full.length} tokens / noprompt ${results.noprompt.length} tokens）`);
console.log('--- full (prompt) ---');
console.log(results.full.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
