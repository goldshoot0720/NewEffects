#!/usr/bin/env node
// 「セイシュンビギナー!」（『ふたりはミルキィホームズ』ED）の逐語時間戳。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large.v3.turbo，DTW token 時間），
// 再把 token 轉成 tools/build-seishun-beginner-fill.mjs 吃得下的格式，逐字對到歌詞上。
//
// 輸入： audio/seishun-beginner.mp3（或 WORK/source.mp3）
// 輸出： WORK/cli.json      whisper-cli 的原始輸出
//        WORK/asr.json      faster-whisper 格式的詞級時間戳
//
// 用法：WORK_DIR=/Volumes/adata/NewEffects-work/milkybeginner node tools/probe-seishun-beginner.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = process.env.WORK_DIR || path.join(root, '.zwork/milkybeginner');
const AUDIO = fs.existsSync(path.join(WORK, 'source.mp3'))
  ? path.join(WORK, 'source.mp3')
  : path.join(root, 'audio/seishun-beginner.mp3');
const LYRICS = path.join(root, 'assets/ref/milky/seishun-beginner-ja.txt');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

fs.mkdirSync(WORK, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-seishun-'));

// 音檔長度（秒）與內嵌標籤，用來決定整首掃描的終點。
const probe = spawnSync(FFMPEG, ['-i', AUDIO], {encoding: 'utf8'});
const info = probe.stderr || '';
const dur = +info.match(/Duration: (\d+):(\d+):(\d+\.\d+)/).slice(1)
  .reduce((a, v, i) => a + v * [3600, 60, 1][i], 0);
for(const m of info.matchAll(/^\s{4}(\w+)\s*:\s*(.+)$/gm)){
  if(['title','artist','album','date','comment'].includes(m[1])) console.log(`  ${m[1]}: ${m[2].trim()}`);
}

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
      words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(3), e: +(from + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  return {words, raw: j};
}

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，開頭與副歌不容易幻聽。
const PROMPT = fs.readFileSync(LYRICS, 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const {words, raw} = run(0, dur, PROMPT);
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'cli.json'), JSON.stringify(raw, null, 1));
fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(words.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ ${path.join(WORK, 'asr.json')}（${words.length} tokens, ${dur.toFixed(1)}s）`);
console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
