#!/usr/bin/env node
// 通用逐字時間戳探測：用 whisper-cli（large.v3-turbo，DTW token 時間）跑音訊，
// 每 15 秒開一個 30 秒視窗，相鄰視窗有 15 秒重疊，輸出 .zwork/<slug>/asr-multi.json。
//
// 整首一次跑完時 whisper 會在間奏幻聽，所以改成視窗式；後續用 tools/merge-asr.mjs
// 依時間順序去重合併，再由 tools/build-*-fill.mjs 對到歌詞。
//
// 用法：node tools/probe-asr.mjs <slug> [音檔路徑]
//   音檔預設 .zwork/<slug>/source.mp3
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];
if (!slug) throw new Error('用法：node tools/probe-asr.mjs <slug> [音檔路徑]');
const WORK = path.join(root, '.zwork', slug);
const AUDIO = path.resolve(root, process.argv[3] || path.join('.zwork', slug, 'source.mp3'));
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';

const TOTAL = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration',
                                            '-of', 'csv=p=0', AUDIO]).toString().trim());
const CHUNK = 30, STEP = 15;

fs.mkdirSync(WORK, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `probe-asr-${slug}-`));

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

const all = [];
for (let start = 0; start < TOTAL; start += STEP) {
  const to = Math.min(TOTAL, start + CHUNK);
  const cached = path.join(WORK, `cli-${start}.json`);
  let raw, words;
  if (fs.existsSync(cached)) {
    raw = JSON.parse(fs.readFileSync(cached, 'utf8'));
    words = [];
    for (const seg of raw.transcription || []) {
      for (const t of seg.tokens || []) {
        const w = (t.text || '').trim();
        if (!w || w.startsWith('_') || w.startsWith('[')) continue;
        const o = t.offsets || {};
        if (o.from == null || o.to == null) continue;
        words.push({w, s: +(start + o.from / 1000).toFixed(3), e: +(start + o.to / 1000).toFixed(3)});
      }
    }
  } else {
    ({words, raw} = run(start, to));
    fs.writeFileSync(cached, JSON.stringify(raw, null, 1));
  }
  console.log(`  ${start}-${to.toFixed(1)}s → ${words.length} tokens${fs.existsSync(cached) ? '' : ''}`);
  all.push({from: start, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/${slug}/asr-multi.json（${all.length} 個視窗）`);
