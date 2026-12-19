#!/usr/bin/env node
// 「CRAZY FOR YOU」用不重疊的視窗再跑一次 whisper：15 秒步進的視窗彼此重疊 15 秒，
// 同一段詞會被兩個視窗各聽一次，兩次的時間還會差幾秒（整首歌的「止まれ この不安よ」
// 就出現過 143 秒與 152 秒兩個版本）。這裡切成不重疊的 25 秒視窗，每段只聽一次，
// 再帶歌詞提示詞，讓 whisper 依歌詞轉出正確的字。
//
// 輸入： .zwork/crazy-for-you/source.mp3
// 輸出： .zwork/crazy-for-you/focus-multi.json / focus-merged.json
//
// 用法：node tools/probe-crazy-for-you-focus.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/crazy-for-you');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/makeine/crazy-for-you-lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const TOTAL = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration',
                                            '-of', 'csv=p=0', AUDIO]).toString().trim());
const CHUNK = 25, STEP = 25;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-crazy-for-you-focus-'));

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
  return {words};
}

const windows = [];
for (let start = 0; start < TOTAL; start += STEP) {
  const to = Math.min(TOTAL, start + CHUNK);
  const {words} = run(start, to);
  console.log(`  ${start}-${to.toFixed(1)}s → ${words.length} tokens`);
  windows.push({from: start, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'focus-multi.json'), JSON.stringify(windows, null, 1));

// 視窗不重疊，本來就沒有重複；同一個時間點上 whisper 偶爾會吐重複的 token（幻聽迴圈），先濾掉。
const merged = [];
for (const win of windows) {
  for (const w of win.words || []) {
    const dup = merged.find(m => m.text === w.w && Math.abs(m.start - w.s) < 0.02 && Math.abs(m.end - w.e) < 0.02);
    if (dup) continue;
    merged.push({start: w.s, end: w.e, text: w.w, words: [{w: w.w, s: w.s, e: w.e}]});
  }
}
merged.sort((a, b) => a.start - b.start);
fs.writeFileSync(path.join(WORK, 'focus-merged.json'), JSON.stringify(merged, null, 1));
console.log(`→ .zwork/crazy-for-you/focus-merged.json（${merged.length} tokens / ${windows.length} 視窗）`);
