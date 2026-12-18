#!/usr/bin/env node
// 「Tapestry」（田中有紀／TVアニメ Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。第3部ED）
// 的逐字時間戳：多窗共識。
//
// whisper-cli 的 DTW 時間戳會隨視窗起點漂移；整首跑一次時，前奏（前 30 秒）
// 還會被幻聽成「作詞・作曲・編曲 初音ミク」這種標題卡，把真正唱到的頭兩句
// 蓋掉。這裡改成每 5 秒開一個 30 秒視窗，每個視窗各自帶歌詞提示詞跑一次，
// 再對同一個字取所有視窗的中位數；單一視窗的漂移與幻聽就會被平均掉。
// 視窗長度必須 ≥30 秒，否則開頭的器樂段落會被吞掉。
//
// 輸入： .zwork/tapestry/source.mp3
// 輸出： .zwork/tapestry/asr-multi.json   每個視窗各自的 token
//
// 用法：node tools/probe-tapestry-multi.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/tapestry');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const TOTAL = 237.9;
// 可用引數指定只跑某一段（秒），例如 node tools/probe-tapestry-multi.mjs 0 60
const FROM = Number(process.argv[2] ?? 0);
const TO = Number(process.argv[3] ?? TOTAL);
const CHUNK = 30, STEP = 5, EDGE = 5;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-tapestry-'));

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，開頭與副歌不容易幻聽。
const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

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

const windows = [];
for (let start = FROM; start + CHUNK < TO; start += STEP) {
  const end = start + CHUNK;
  windows.push({from: start, to: end, lo: start + (start > 0 ? EDGE : 0), hi: end - EDGE});
}
if (TO - FROM >= CHUNK) {
  windows.push({from: TO - CHUNK, to: TO, lo: TO - CHUNK + EDGE, hi: TO});
}

const all = [];
for (const win of windows) {
  const got = run(win.from, win.to).filter(w => w.e > win.lo && w.s < win.hi);
  all.push({from: win.from, to: win.to, words: got});
  console.log(`  ${win.from}-${win.to}s → ${got.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/tapestry/asr-multi.json（${all.length} 個視窗）`);
