#!/usr/bin/env node
// 「ドライブイン鳥(フランシュシュ ver.)」（フランシュシュ／TVアニメ『ゾンビランドサガ』
// CM 歌）の逐語時間戳。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large.v3-turbo，DTW token 時間），
// 再把 token 轉成逐字對齊吃得下的格式，對到歌詞上。
//
// 輸入： audio/drive-in-tori.mp3
// 輸出： .zwork/drive-in-tori/cli.json   whisper-cli 的原始輸出
//        .zwork/drive-in-tori/asr.json   詞級時間戳
//
// 用法：node tools/probe-drive-in-tori.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/drive-in-tori');
const AUDIO = path.join(root, 'audio/drive-in-tori.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

fs.mkdirSync(WORK, {recursive: true});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-drive-in-tori-'));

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

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，數字跟「鳥」的段落不容易幻聽。
const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/zls/drive-in-tori-lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
                                                '-of', 'csv=p=0', AUDIO]).toString().trim());
const {words, raw} = run(0, duration, PROMPT);
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'cli.json'), JSON.stringify(raw, null, 1));
fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(words.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/drive-in-tori/asr.json（${words.length} tokens）`);
console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
