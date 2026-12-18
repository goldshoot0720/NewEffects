#!/usr/bin/env node
// 「すきっちゃん！からチュッ」兩段副歌的提示詞版 ASR。
//
// 純白 ASR 聽不到這首歌的副歌「どこでん がっぱ たのしか どっさい」
// （節奏快、又疊在熱鬧的伴奏上），帶上副歌提示詞才聽得到。
// 這裡補跑兩處：開頭 0–16 秒（副歌第一次出現）與 193–207 秒（最後一次副歌）。
//
// 輸入： audio/sukitchan-karatsu.mp3
// 輸出： .zwork/sukitchan/asr-chorus.json   [{from, to, words}]
//
// 用法：node tools/probe-sukitchan-chorus.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/sukitchan');
const AUDIO = path.join(root, 'audio/sukitchan-karatsu.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const PROMPT = 'どこでん がっぱ たのしか どっさい すきっちゃん からチュッ カラカラカラカラ';

fs.mkdirSync(WORK, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-sukitchan-chorus-'));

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

const SEGMENTS = [[0, 16], [193, 207]];
const out = [];
for (const [from, to] of SEGMENTS) {
  const words = run(from, to);
  console.log(`  ${from}-${to}s → ${words.length} tokens`);
  out.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'asr-chorus.json'), JSON.stringify(out, null, 1));
console.log(`→ .zwork/sukitchan/asr-chorus.json（${out.length} 段）`);
