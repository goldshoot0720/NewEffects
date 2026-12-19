#!/usr/bin/env node
// 「リルラ リルハ」（八奈見杏菜 CV 遠野ひかる／マケイン応援！カバーソングコレクション）の
// 逐語時間戳。
//
// whisper-cli の DTW 時間戳會隨視窗起點漂移，所以這裡先整首跑一次（拿句子層級的時間），
// 再每 10 秒開一個 30 秒視窗重跑，由 tools/consensus-rirura-riruha.py 逐字取中位數。
//
// 入力： .zwork/rirura-riruha/source.mp3
// 出力： .zwork/rirura-riruha/cli-full.json   whisper-cli 整首的原始輸出
//        .zwork/rirura-riruha/asr-full.json    faster-whisper 格式（整首）
//        .zwork/rirura-riruha/asr-multi.json   每個視窗各自的 token
//
// 用法：node tools/probe-rirura-riruha.mjs [--full] [--prompt]
//   --full    只跑整首（第一次摸結構時用）
//   --prompt  視窗重跑時帶上歌詞提示詞
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/rirura-riruha');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const argv = process.argv.slice(2);
const ONLY_FULL = argv.includes('--full');
const USE_PROMPT = argv.includes('--prompt');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-rirura-riruha-'));

const TOTAL = +execFileSync('/opt/homebrew/bin/ffprobe', ['-v', 'error', '-show_entries',
  'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', AUDIO], {encoding: 'utf8'}).trim();
const CHUNK = 30, STEP = 10, EDGE = 5;

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，副歌不容易幻聽。
const PROMPT = fs.existsSync(path.join(WORK, 'lyrics-ja.txt'))
  ? fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
      .replace(/\n+/g, ' ').replace(/[()（）]/g, ' ').trim()
  : '';

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                'large.v3.turbo', '-t', '8', '-of', out];
  if (prompt) args.push('--prompt', prompt);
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
const full = run(0, TOTAL, USE_PROMPT ? PROMPT : '');
fs.writeFileSync(path.join(WORK, 'cli-full.json'), JSON.stringify(full.raw, null, 1));
fs.writeFileSync(path.join(WORK, 'asr-full.json'), JSON.stringify(full.words.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`整首 → ${full.words.length} tokens`);
console.log('--- 整首逐句 ---');
for (const seg of full.raw.transcription || []) {
  const t = (seg.offsets || {});
  console.log(`[${((t.from || 0) / 1000).toFixed(2)}-${((t.to || 0) / 1000).toFixed(2)}] ${(seg.text || '').trim()}`);
}

if (ONLY_FULL) {
  fs.rmSync(tmp, {recursive: true, force: true});
  process.exit(0);
}

// 每 10 秒開一個 30 秒視窗重跑，逐字取中位數。
const windows = [];
for (let start = 0; start + CHUNK < TOTAL; start += STEP) {
  const end = start + CHUNK;
  windows.push({from: start, to: end, lo: start + (start > 0 ? EDGE : 0), hi: end - EDGE});
}
windows.push({from: Math.max(0, TOTAL - CHUNK), to: TOTAL, lo: Math.max(0, TOTAL - CHUNK) + EDGE, hi: TOTAL});

const all = [];
for (const win of windows) {
  const got = run(win.from, win.to, USE_PROMPT ? PROMPT : '').words
    .filter(w => w.e > win.lo && w.s < win.hi);
  all.push({from: win.from, to: win.to, words: got});
  console.log(`  ${win.from}-${win.to}s → ${got.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/rirura-riruha/asr-multi.json（${all.length} 個視窗）`);
