#!/usr/bin/env node
// 「soldier game」的逐句時間戳：每句各開一個視窗跑 whisper-cli。
//
// 整首一次跑時，開頭的間奏會讓 whisper 幻聽成「作詞・作曲・編曲」，
// 副歌前的倒數也整段聽不出來；逐句開窗才能把每一句的起唱與收尾夾準。
//
// 輸入： .zwork/soldier/source.mp3
// 輸出： .zwork/soldier/lines-asr.json  每句的 token 時間
//
// 用法：node tools/probe-soldier-lines.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/soldier');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const END = 223.64;

// 每句的大致區間（由整首 ASR 與逐段視窗交叉比對而得）
const WINDOWS = [
  [17.0, 27.0], [27.0, 31.0], [31.0, 36.5], [37.0, 40.6], [41.0, 43.6],
  [44.0, 47.5], [48.0, 53.8], [54.0, 59.0], [59.0, 61.3], [61.7, 65.3],
  [65.8, 69.6], [69.4, 70.6], [71.4, 74.8], [73.8, 92.0], [92.7, 95.7],
  [96.2, 102.4], [102.9, 105.7], [106.3, 109.7], [110.1, 114.7], [115.0, 119.6],
  [120.0, 124.1], [124.1, 127.2], [127.2, 130.9], [131.3, 134.7], [134.9, 136.2],
  [136.7, 139.8], [160.8, 163.2], [163.0, 167.7], [167.7, 170.4], [170.8, 174.2],
  [174.7, 176.7], [177.5, 181.9], [182.4, 184.9], [185.4, 189.1], [189.5, 192.8],
  [193.2, 194.6], [194.8, 199.4],
];

const PRE = 0.8;
const POST = 1.0;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'soldier-lines-'));
const out = [];

WINDOWS.forEach(([from, to], i) => {
  const s = Math.max(0, from - PRE);
  const e = Math.min(END, to + POST);
  const wav = path.join(tmp, `w${i}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(s), '-t', String(e - s),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const of = path.join(tmp, `o${i}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-mc', '0', '-of', of],
               {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(of + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      words.push({w, s: +(s + (o.from || 0) / 1000).toFixed(3), e: +(s + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  out.push({i, window: [s, e], words});
  console.log(`${String(i + 1).padStart(2)} ${s.toFixed(1)}-${e.toFixed(1)}  ` +
              words.map(x => `${x.s.toFixed(2)}${x.w}`).join(' '));
});

fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'lines-asr.json'), JSON.stringify(out, null, 1));
console.log(`→ .zwork/soldier/lines-asr.json（${out.length} 句）`);
