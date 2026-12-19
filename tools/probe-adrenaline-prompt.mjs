#!/usr/bin/env node
// 「adrenaline!!!」有幾段 whisper 聽不清楚：
//  1. 慢板的「ゆっくり(ゆっくり) 焦んない(焦んない) 自分の(自分の)」，
//     和聲的括號內容沒有被聽出來，括號裡的字對不到時間；
//  2.「そう���！ めぐる めぐる」「毎日冒険なんだって」幾處聽成別的字。
//
// 這裡把歌詞當提示詞重跑這幾段視窗，讓 whisper 照著歌詞的音去對時間。
//
// 輸入： .zwork/adrenaline/source.mp3
// 輸出： .zwork/adrenaline/prompt-multi.json   帶提示詞的視窗 token
//
// 用法：node tools/probe-adrenaline-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/adrenaline');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

// 提示詞：把括號裡的和聲也展開，讓 whisper 有機會聽出來。
const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/eromanga/adrenaline-lyrics-ja.txt'), 'utf8')
  .replace(/[（(]([^）)]*)[）)]/g, ' $1 ')
  .replace(/[\n、。！]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-adrenaline-prompt-'));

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

// 慢板兩句、第一句、兩處副歌與末段。
const RANGES = [[14, 32], [106, 118], [124, 136], [185, 210], [204, 216]];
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
for (const win of windows) {
  console.log(`\n[${win.from}-${win.to}] ` + win.words.map(w => `${w.s.toFixed(2)}:${w.w}`).join(' '));
}
