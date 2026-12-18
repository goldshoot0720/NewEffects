#!/usr/bin/env node
// 「カントリー・ロード covered by 午前二時のねむ」（YouTube PmupVxev6_M）的逐語時間戳。
//
// whisper-cli 的 DTW 時間戳會隨視窗起點漂移，副歌重複的段落整首只跑一次容易對錯位置，
// 所以這裡先整首跑一次（拿句子層級的時間），再每 10 秒開一個 30 秒視窗重跑，
// 由 tools/consensus-country-roads.py 逐字取中位數。
//
// 入力： .zwork/country-roads/source.mp3
// 出力： .zwork/country-roads/cli-full[-np].json   whisper-cli 整首的原始輸出
//        .zwork/country-roads/asr-full[-np].json    faster-whisper 格式（整首）
//        .zwork/country-roads/asr-multi[-np].json   每個視窗各自的 token
//
// 用法：node tools/probe-country-roads.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/country-roads');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-country-roads-'));

// --no-prompt：不帶歌詞提示詞。副歌那句「Country road」是英文唱法，帶提示詞時
// whisper 會把主歌也聽成 Country road，所以主歌段要靠不帶提示詞的視窗來校。
const NOPROMPT = process.argv.includes('--no-prompt');
const SUFFIX = NOPROMPT ? '-np' : '';

const TOTAL = +execFileSync('/opt/homebrew/bin/ffprobe', ['-v', 'error', '-show_entries',
  'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', AUDIO], {encoding: 'utf8'}).trim();
const CHUNK = 30, STEP = 10, EDGE = 5;

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，副歌重複段不容易幻聽。
const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                'large.v3.turbo', '-t', '8', '-of', out];
  if (!NOPROMPT) args.push('--prompt', PROMPT);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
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
fs.writeFileSync(path.join(WORK, `cli-full${SUFFIX}.json`), JSON.stringify(full.raw, null, 1));
fs.writeFileSync(path.join(WORK, `asr-full${SUFFIX}.json`), JSON.stringify(full.words.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`整首 → ${full.words.length} tokens`);

// 每 10 秒開一個 30 秒視窗重跑，逐字取中位數。
const windows = [];
for (let start = 0; start + CHUNK < TOTAL; start += STEP) {
  const end = start + CHUNK;
  windows.push({from: start, to: end, lo: start + (start > 0 ? EDGE : 0), hi: end - EDGE});
}
windows.push({from: Math.max(0, TOTAL - CHUNK), to: TOTAL, lo: Math.max(0, TOTAL - CHUNK) + EDGE, hi: TOTAL});

const all = [];
for (const win of windows) {
  const got = run(win.from, win.to).words.filter(w => w.e > win.lo && w.s < win.hi);
  all.push({from: win.from, to: win.to, words: got});
  console.log(`  ${win.from}-${win.to}s → ${got.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, `asr-multi${SUFFIX}.json`), JSON.stringify(all, null, 1));
console.log(`→ .zwork/country-roads/asr-multi${SUFFIX}.json（${all.length} 個視窗）`);
