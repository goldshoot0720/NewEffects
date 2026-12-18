#!/usr/bin/env node
// 「バタフライエフェクト」的逐語時間戳：整首切窗跑 whisper-cli。
//
// 這支音檔長 278 秒，整首一次跑 whisper-cli 會陷入幻聽迴圈
// （反覆輸出「作詞・作曲・編曲 初音ミク」），所以改成每 38 秒切一窗、
// 每窗 40 秒（含 2 秒重疊），只收每窗中央 38 秒的 token，再依時間接回整首。
//
// 輸入： .zwork/butterfly/source.mp3
// 輸出： .zwork/butterfly/asr.json   faster-whisper 格式的詞級時間戳
//        .zwork/butterfly/windows.json 各窗原始 token
//
// 用法：node tools/probe-butterfly-windows.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/butterfly');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const LEN = 40, STEP = 38;
const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
                                                '-of', 'csv=p=0', AUDIO]).toString().trim());

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-bf-win-'));
const windows = [];
const all = [];

for (let from = 0; from < duration; from += STEP) {
  const to = Math.min(duration, from + LEN);
  if (to - from < 4) break;
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                       '-t', '8', '-of', out], {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const ofs = t.offsets || {};
      const s = +(from + (ofs.from || 0) / 1000).toFixed(3);
      const e = +(from + (ofs.to || 0) / 1000).toFixed(3);
      // 只留這窗中央的 token，重疊的兩秒交給下一窗，避免同一句被收兩次。
      const mid = (s + e) / 2;
      if (mid < from + 1 || mid > to - 1) continue;
      words.push({w, s, e});
    }
  }
  windows.push({from, to, words});
  all.push(...words);
  console.log(`[${from.toFixed(0)}-${to.toFixed(0)}] ${words.length} tokens`);
}

fs.rmSync(tmp, {recursive: true, force: true});
all.sort((a, b) => a.s - b.s || a.e - b.e);
const merged = [];
for (const w of all) {
  const last = merged[merged.length - 1];
  if (last && w.s < last.e + 0.02) continue;   // 時間重疊的 token 只留一個
  merged.push(w);
}

fs.writeFileSync(path.join(WORK, 'windows.json'), JSON.stringify(windows, null, 1));
fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(merged.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/butterfly/asr.json（${merged.length} tokens）`);
console.log(merged.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
