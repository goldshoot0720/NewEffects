#!/usr/bin/env node
// 「特攻DANCE ～DAWN OF THE BAD～」幾段唱腔含糊的視窗，改帶歌詞提示詞重跑。
//
// 不帶提示詞時，whisper 把第一次的「特攻DANCE」喊聲聽成「どうせ」，
// 把最後的「夜露死苦」和聲聽成「ご視聴ありがとうございました」；
// 帶上歌詞提示詞後，這幾段才轉得出原文。
//
// 輸入： .zwork/tokkou/source.mp3
// 輸出： .zwork/tokkou/prompt-multi.json   帶提示詞的視窗 token
//
// 用法：node tools/probe-tokkou-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/tokkou');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/zls/tokkou-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-tokkou-prompt-'));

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

// 含糊的段落：第一次的「特攻DANCE」喊聲（90 秒附近）、最後的喊聲與和聲（218 秒之後）。
const RANGES = [[0, 24], [85, 106], [218, 234], [230, 253]];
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
