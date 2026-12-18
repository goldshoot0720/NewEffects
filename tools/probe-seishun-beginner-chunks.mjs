#!/usr/bin/env node
// 「セイシュンビギナー!」逐字時間戳（分割版）。
//
// 整首跑 whisper-cli 時，73.8 秒之後會進入重複迴圈（同一句「青春ビギナーズ　冒険の予感」
// 被複述幾十次），所以改成切成 20 秒左右的小段各跑一次，各段用 DTW 取 token 時間，
// 再把重疊段落的 token 合併（同一個 token 只留一次）。
//
// 輸入： audio/seishun-beginner.mp3
// 輸出： assets/ref/milky/asr-seishun-beginner.json
//        [{start, end, text, words:[{w, s, e}]}]（絕對時間，秒）
//
// 用法：WORK_DIR=/Volumes/adata/NewEffects-work/milkybeginner node tools/probe-seishun-beginner-chunks.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = process.env.WORK_DIR || path.join(root, '.zwork/milkybeginner');
const AUDIO = path.join(root, 'audio/seishun-beginner.mp3');
const OUT = path.join(root, 'assets/ref/milky/asr-seishun-beginner.json');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const probe = spawnSync(FFMPEG, ['-i', AUDIO], {encoding: 'utf8'});
const dur = +(probe.stderr || '').match(/Duration: (\d+):(\d+):(\d+\.\d+)/).slice(1)
  .reduce((a, v, i) => a + v * [3600, 60, 1][i], 0);

// 人聲區間 14 秒到曲末，每段 20 秒、重疊 5 秒。
const RANGES = [];
for (let from = 14; from < dur - 6; from += 15) RANGES.push([from, Math.min(from + 20, dur - 2)]);

fs.mkdirSync(WORK, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-seishun-chunks-'));
const all = [];

for (const [from, to] of RANGES) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                      '-t', '8', '-of', out], {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  for (const seg of j.transcription || []) {
    const words = [];
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      words.push({
        w,
        s: +(from + (o.from || 0) / 1000).toFixed(3),
        e: +(from + (o.to || 0) / 1000).toFixed(3),
      });
    }
    if (!words.length) continue;
    all.push({
      start: words[0].s,
      end: words[words.length - 1].e,
      text: (seg.text || '').trim(),
      words,
    });
  }
  console.log(`[${from}–${to}] ${all[all.length - 1]?.text ?? ''}`);
}
fs.rmSync(tmp, {recursive: true, force: true});

all.sort((a, b) => a.start - b.start);

// 合併重疊段落：token 以「文字 + 時間」比對，時間差 0.4 秒內視為同一個字，只留一次。
const merged = [];
for (const seg of all) {
  const last = merged[merged.length - 1];
  const fresh = [];
  for (const w of seg.words) {
    const dup = last && last.words.some(x => x.w === w.w && Math.abs(x.s - w.s) < 0.4);
    if (!dup) fresh.push(w);
  }
  if (!fresh.length) continue;
  merged.push({start: fresh[0].s, end: fresh[fresh.length - 1].e, text: seg.text, words: fresh});
}

fs.writeFileSync(OUT, JSON.stringify(merged, null, 1) + '\n');
console.log(`→ ${path.relative(root, OUT)}：${merged.length} 段、`
  + `${merged.reduce((n, s) => n + s.words.length, 0)} tokens`);
