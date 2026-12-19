#!/usr/bin/env node
// 對整首歌切窗跑 whisper-cli（large-v3-turbo，DTW token 時間），合併成一份粗時間軸。
//
// 整首一次跑容易幻聽（整段輸出「作詞・作曲・編曲　初音ミク」之類的旁白），
// 切成 30 秒視窗、每 15 秒一窗（重疊一半）才逐句轉得準。
// 相鄰視窗重疊區的字會被轉兩次，這裡只留第一次出現的，時間順序才不會亂。
//
// 輸入： .zwork/ryukawa/source.mp3
// 輸出： .zwork/ryukawa/asr.json   faster-whisper 格式（build-fill.py 直接吃）
//
// 用法：node tools/probe-ryukawa.mjs [起] [訖]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/ryukawa');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const audio = path.join(WORK, 'source.mp3');

function probeDuration(file) {
  const out = execFileSync('/opt/homebrew/bin/ffprobe', ['-v', 'error', '-show_entries',
    'format=duration', '-of', 'default=nw=1:nk=1', file], {encoding: 'utf8'});
  return Math.floor(Number(out.trim()));
}

const WIN = 30;          // 視窗長度
const STEP = 15;         // 視窗步進
const EDGE = 1.5;        // 每個視窗頭尾各捨棄這麼多秒（邊界最容易幻聽）

const from = Number(process.argv[2] || 0);
const to = Number(process.argv[3] || probeDuration(audio));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-ryukawa-'));
const words = [];
let n = 0;
for (let s = from; s < to; s += STEP) {
  const e = Math.min(to, s + WIN);
  const wav = path.join(tmp, `w${n}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(s), '-t', String(e - s),
    '-i', audio, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${n}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np',
    '-dtw', 'large.v3.turbo', '-t', '8', '-of', out], {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      const ts = s + (o.from || 0) / 1000;
      const te = s + (o.to || 0) / 1000;
      if (ts < s + EDGE || te > e - EDGE) continue;
      words.push({w, s: +ts.toFixed(3), e: +te.toFixed(3)});
    }
  }
  n += 1;
  process.stderr.write(`視窗 ${n} (${s}-${e}s) → ${words.length} tokens\n`);
}
fs.rmSync(tmp, {recursive: true, force: true});

words.sort((a, b) => a.s - b.s);
const merged = [];
for (const w of words) {
  if (merged.some(m => Math.abs(m.s - w.s) < 0.12)) continue;
  merged.push(w);
}
fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(merged.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/ryukawa/asr.json（${merged.length} tokens / ${n} 視窗）`);
console.log(merged.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
