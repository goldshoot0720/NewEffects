#!/usr/bin/env node
// 「はかりたい好感度」（千歳茉莉花(CV.内田真礼)／TVアニメ「茉莉花ちゃんの好感度はぶっ壊れている」OP）
// 的逐語時間戳。
//
// 做法：每 15 秒开一个 30 秒视窗跑 whisper-cli（large.v3-turbo，DTW token 时间），
// 相邻视窗有 15 秒重叠，后续由 tools/merge-marikowa-asr.mjs 依时间顺序去重合并。
// 整首一次跑完时 whisper 会在间奏幻听，所以改成视窗式。
//
// 输入： audio/hakari-tai-koufido.mp3
// 输出： .zwork/marikowa/asr-multi.json   逐视窗 token
//
// 用法：node tools/probe-marikowa.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/marikowa');
const AUDIO = path.join(root, 'audio/hakari-tai-koufido.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 226.94;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-marikowa-'));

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

fs.mkdirSync(WORK, {recursive: true});
const all = [];
for (const [from, to] of windows) {
  const {words} = run(from, to);
  all.push(...words);
  console.error(`[${from}-${to}] ${words.length} tokens`);
}
all.sort((a, b) => a.s - b.s);
fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
fs.rmSync(tmp, {recursive: true, force: true});
console.log(`→ .zwork/marikowa/asr-multi.json（${all.length} tokens）`);
