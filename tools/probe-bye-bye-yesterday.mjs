#!/usr/bin/env node
// 「バイバイ YESTERDAY」（3年E組うた担／TVアニメ「暗殺教室 第2期」新OP）的逐字時間戳。
//
// 做法：每 15 秒開一個 30 秒視窗跑 whisper-cli（large.v3-turbo，DTW token 時間），
// 相鄰視窗有 15 秒重疊，後續由 tools/merge-bye-bye-yesterday-asr.mjs 依時間順序去重合併。
// 整首一次跑完時 whisper 會在間奏幻聽，所以改成視窗式。
//
// 輸入： audio/bye-bye-yesterday.mp3
// 輸出： .zwork/byby/cli-<from>.json  whisper-cli 的原始輸出
//        .zwork/byby/asr-multi.json   逐視窗 token
//
// 用法：node tools/probe-bye-bye-yesterday.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/byby');
const AUDIO = path.join(root, 'audio/bye-bye-yesterday.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 248.8;

fs.mkdirSync(WORK, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-byby-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', out],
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
const windows = [];
for (let start = 0; start < TOTAL; start += STEP) {
  windows.push([start, Math.min(TOTAL, start + CHUNK)]);
}

const all = [];
for (const [from, to] of windows) {
  const {words, raw} = run(from, to);
  console.log(`  ${from}-${to.toFixed(1)}s → ${words.length} tokens`);
  fs.writeFileSync(path.join(WORK, `cli-${from}.json`), JSON.stringify(raw, null, 1));
  all.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/byby/asr-multi.json（${all.length} 個視窗）`);
