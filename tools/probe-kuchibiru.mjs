#!/usr/bin/env node
// 「くちびるチャック」（高島南高校こえごとがーるず／OVA「こえでおしごと！」エンディング・テーマ）
// 的逐語時間戳。
//
// 做法：每 15 秒開一個 30 秒視窗跑 whisper-cli（large-v3-turbo，DTW token 時間），
// 相鄰視窗有 15 秒重疊，後續由 tools/merge-kuchibiru-asr.mjs 依時間順序去重合併。
// 視窗帶上歌詞提示詞，避免整首一次跑時在間奏幻聽。
//
// 輸入： .zwork/kuchibiru/source.mp3
// 輸出： .zwork/kuchibiru/cli-<from>.json  whisper-cli 的原始輸出
//        .zwork/kuchibiru/asr-multi.json   逐視窗 token
//
// 用法：node tools/probe-kuchibiru.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/kuchibiru');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 245.06;

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/koe/kuchibiru-chuck-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-kuchibiru-'));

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
console.log(`→ .zwork/kuchibiru/asr-multi.json（${all.length} 個視窗）`);
