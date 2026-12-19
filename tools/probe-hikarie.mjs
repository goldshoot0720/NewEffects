#!/usr/bin/env node
// 「光へ」（フランシュシュ／TVアニメ『ゾンビランドサガ』1期 ED）的逐字時間戳。
//
// 做法：整首跑一次 whisper-cli（large.v3-turbo，DTW token 時間）當粗估，
// 再改成每 15 秒開一個 30 秒視窗，逐窗各自轉寫，由 tools/consensus-hikarie-asr.py
// 取中位數合併成單一條時間軸（與 tools/consensus-ryugajo-asr.py 同一套做法）。
//
// 輸入： .zwork/hikarie/source.mp3
// 輸出： .zwork/hikarie/cli.json       whisper-cli 的原始輸出
//        .zwork/hikarie/asr.json       faster-whisper 格式的詞級時間戳
//        .zwork/hikarie/asr-multi.json 每個視窗各自的 token（--windows）
//
// 用法：node tools/probe-hikarie.mjs [--windows]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/hikarie');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-hikarie-'));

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
      if (o.from == null || o.to == null) continue;
      words.push({w, s: +(from + o.from / 1000).toFixed(3), e: +(from + o.to / 1000).toFixed(3)});
    }
  }
  return {words, raw: j};
}

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，開頭與副歌不容易幻聽。
const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
                                                '-of', 'csv=p=0', AUDIO]).toString().trim());

// 分段視窗：每段都在一句話的內部，whisper 才不會在器樂段幻聽。
// 這組區間是照逐句校正過的時間窗切出來的。
const SECTIONS = [[0, 24], [23, 46], [45, 62], [60, 86], [85, 100], [88, 120], [115, 135],
                  [128, 152], [150, 172], [168, 190], [186, 206]];

if (process.argv.includes('--sections')) {
  const all = [];
  for (const [from, to] of SECTIONS) {
    const {words, raw} = run(from, to, PROMPT);
    console.log(`  ${from}-${to}s → ${words.length} tokens`);
    fs.writeFileSync(path.join(WORK, `cli-sec-${from}.json`), JSON.stringify(raw, null, 1));
    all.push({from, to, words});
  }
  fs.rmSync(tmp, {recursive: true, force: true});
  fs.writeFileSync(path.join(WORK, 'asr-sections.json'), JSON.stringify(all, null, 1));
  console.log(`→ .zwork/hikarie/asr-sections.json（${all.length} 個視窗）`);
} else if (process.argv.includes('--windows')) {
  const CHUNK = 30, STEP = 15;
  const windows = [];
  for (let start = 0; start < duration; start += STEP) {
    windows.push([start, Math.min(duration, start + CHUNK)]);
  }
  const all = [];
  for (const [from, to] of windows) {
    const {words, raw} = run(from, to, PROMPT);
    console.log(`  ${from}-${to.toFixed(1)}s → ${words.length} tokens`);
    fs.writeFileSync(path.join(WORK, `cli-${from}.json`), JSON.stringify(raw, null, 1));
    all.push({from, to, words});
  }
  fs.rmSync(tmp, {recursive: true, force: true});
  fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
  console.log(`→ .zwork/hikarie/asr-multi.json（${all.length} 個視窗）`);
} else {
  const {words, raw} = run(0, duration, PROMPT);
  fs.rmSync(tmp, {recursive: true, force: true});
  fs.writeFileSync(path.join(WORK, 'cli.json'), JSON.stringify(raw, null, 1));
  fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(words.map(w => ({
    start: w.s, end: w.e, text: w.w, words: [w],
  })), null, 1));
  console.log(`→ .zwork/hikarie/asr.json（${words.length} tokens）`);
  console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
}
