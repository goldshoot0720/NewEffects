#!/usr/bin/env node
// 「Treasure Chest」（田中有紀／TVアニメ Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。 第1部ED）
// 的分段時間戳。
//
// 整首跑一次（tools/probe-treasure.mjs）之後，幾處需要更細的切窗再確認：
//   ・28–35 秒：句首「ピュアな本音(ひかり)を連れてRESTART」（整首那次把「本音(ひかり)」聽成「光」）
//   ・83–90 秒：副歌「MOVE ON！」（整首那次被聽成「目を」）
//   ・132–143 秒：副歌「GOES ON！」與橋段開頭「水溜まりに 映り込んだ」
//   ・219–226 秒：最後一遍副歌的「MOVE ON！」
//
// 輸入： .zwork/treasure/source.mp3
// 輸出： .zwork/treasure/win-<from>-<to>.json  每個切窗的詞級時間戳
//
// 用法：node tools/probe-treasure-windows.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/treasure');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-treasure-win-'));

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

const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

// [起, 訖, 是否帶歌詞提示詞]
const WINDOWS = [
  [27, 35, true],
  [27, 35, false],
  [83, 90, true],
  [83, 90, false],
  [132, 143, true],
  [132, 143, false],
  [219, 226, true],
];

for (const [from, to, withPrompt] of WINDOWS) {
  const words = run(from, to, withPrompt ? PROMPT : '');
  const tag = withPrompt ? 'p' : 'n';
  const dest = path.join(WORK, `win-${from}-${to}${tag}.json`);
  fs.writeFileSync(dest, JSON.stringify(words, null, 1));
  console.log(`\n=== ${from}–${to}s ${withPrompt ? '(帶歌詞)' : '(不帶歌詞)'} → ${path.basename(dest)}`);
  console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
}
fs.rmSync(tmp, {recursive: true, force: true});
