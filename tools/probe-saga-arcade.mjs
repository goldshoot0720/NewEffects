#!/usr/bin/env node
// TVアニメ「ゾンビランドサガ」第2話挿入歌「サガ・アーケードラップ」
// （サガ・アーケードラッパーズ）の逐語時間戳。
//
// 做法：每 15 秒開一個 30 秒視窗跑 whisper-cli（large.v3-turbo，DTW token 時間），
// 相鄰視窗有 15 秒重疊，後續由 tools/merge-saga-arcade-asr.mjs 依時間順序去重合併。
// Rap 的咬字很密，整首一次跑完容易幻聽，所以改成視窗式並帶歌詞提示詞。
//
// 輸入： .zwork/saga-arcade/source.mp3
// 出力： .zwork/saga-arcade/win-<from>-<to>.json  whisper-cli 的原始輸出
//        .zwork/saga-arcade/asr-multi.json        逐視窗 token
//
// 用法：node tools/probe-saga-arcade.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/saga-arcade');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const PROMPT = path.join(WORK, 'prompt.txt');
const TOTAL = 60.746667;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-saga-arcade-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                'large.v3.turbo', '-t', '8', '-of', out];
  if (fs.existsSync(PROMPT)) args.push('--prompt', fs.readFileSync(PROMPT, 'utf8').replace(/\s+/g, ' ').trim());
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

const CHUNK = 30, STEP = 15;
const windows = [];
for (let start = 0; start < TOTAL; start += STEP) {
  windows.push([start, Math.min(TOTAL, start + CHUNK)]);
}

const all = [];
for (const [from, to] of windows) {
  const {words, raw} = run(from, to);
  console.log(`  ${from}-${to.toFixed(1)}s → ${words.length} tokens`);
  fs.writeFileSync(path.join(WORK, `win-${from}-${to.toFixed(0)}.json`), JSON.stringify(raw, null, 1));
  all.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/saga-arcade/asr-multi.json（${all.length} 個視窗）`);
