#!/usr/bin/env node
// 「路地裏の宇宙少年」帶歌詞提示詞的視窗重跑。
//
// 沒有提示詞時 whisper 把「路地裏で夢を見る」聽成「 お自由地だって…���」，
// 也把橋段的「思うばかりじゃ」重複成兩次；帶上歌詞提示詞就轉得準得多。
//
// 輸入： .zwork/rojiura/source.mp3
//        assets/ref/daiguard/lyrics-ja.txt（沒有注音，直接當提示詞）
// 輸出： .zwork/rojiura/prompt-<from>.json  whisper-cli 的原始輸出
//        .zwork/rojiura/asr-prompt-multi.json   逐視窗 token
//
// 用法：node tools/probe-rojiura-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/rojiura');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 205.67;

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/daiguard/lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）“”]/g, ' ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-rojiura-prompt-'));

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
  return {words, raw: j};
}

const CHUNK = 30, STEP = 15;
const all = [];
for (let start = 0; start < TOTAL; start += STEP) {
  const to = Math.min(TOTAL, start + CHUNK);
  const {words, raw} = run(start, to);
  console.log(`  ${start}-${to.toFixed(1)}s → ${words.length} tokens`);
  fs.writeFileSync(path.join(WORK, `prompt-${start}.json`), JSON.stringify(raw, null, 1));
  all.push({from: start, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-prompt-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/rojiura/asr-prompt-multi.json（${all.length} 個視窗）`);
