#!/usr/bin/env node
// 「オー・シャンゼリゼ」（午前二時のねむ カバー）の逐語時間戳。
//
// 曲の途中で同じ副歌が何度も繰り返されるので、歌詞をそのまま提示詞にして
// 幻listenを減らし、30 秒視窗を 10 秒ずつずらして重ねて走らせる。
// 各視窗の token は tools/consensus-champs-elysees.py が中位値でまとめる。
//
// 入力： .zwork/champs-elysees/source.mp3
// 出力： .zwork/champs-elysees/cli-full.json   whisper-cli 整首の原始輸出
//        .zwork/champs-elysees/asr-full.json    faster-whisper 格式（整首）
//        .zwork/champs-elysees/asr-multi.json   每個視窗各自的 token
//
// 用法：node tools/probe-champs-elysees.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/champs-elysees');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-champs-elysees-'));

const TOTAL = +execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration',
  '-of', 'default=noprint_wrappers=1:nokey=1', AUDIO], {encoding: 'utf8'}).trim();
const CHUNK = 30, STEP = 10, EDGE = 5;

// 歌詞提示詞：副歌の繰り返しで幻聽しやすいので、 repetitive な歌詞を渡す。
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
  return {words, raw: j};
}

// 整首跑一次：句子層級的時間靠它。
const full = run(0, TOTAL);
fs.writeFileSync(path.join(WORK, 'cli-full.json'), JSON.stringify(full.raw, null, 1));
fs.writeFileSync(path.join(WORK, 'asr-full.json'), JSON.stringify(full.words.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`整首 → ${full.words.length} tokens`);

// 每 10 秒開一個 30 秒視窗重跑。
const windows = [];
for (let start = 0; start + CHUNK < TOTAL; start += STEP) {
  windows.push({from: start, to: start + CHUNK, lo: start + (start > 0 ? EDGE : 0), hi: start + CHUNK - EDGE});
}
windows.push({from: Math.max(0, TOTAL - CHUNK), to: TOTAL,
              lo: Math.max(0, TOTAL - CHUNK) + EDGE, hi: TOTAL});

const all = [];
for (const win of windows) {
  const got = run(win.from, win.to).words.filter(w => w.e > win.lo && w.s < win.hi);
  all.push({from: win.from, to: win.to, words: got});
  console.log(`  ${win.from}-${win.to}s → ${got.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/champs-elysees/asr-multi.json（${all.length} 個視窗）`);
