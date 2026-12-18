#!/usr/bin/env node
// 逐句核對「feel my soul」的時間軸：把每一句的音檔切出來單獨跑 whisper-cli，
// 再跟歌詞比對相似度。整首一次跑出來的時間有時會整句偏移，���句驗證才看得出來。
//
// 輸入： assets/ref/makeine/feel-my-soul.json（句子的時間窗）
//       .zwork/feel-my-soul/source.mp3
// 輸出： .zwork/feel-my-soul/verify.json   每句的辨識文字
//
// 用法：node tools/verify-feel-my-soul.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/feel-my-soul');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const fill = JSON.parse(fs.readFileSync(path.join(root, 'assets/ref/makeine/feel-my-soul.json'), 'utf8'));
// --lang en：英文的句子用英文模型再驗一次（英文在日文語言下常常聽成別的句子）
const args = process.argv.slice(2);
const lang = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : 'ja';
const englishOnly = args.includes('--english-only');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-feel-my-soul-'));
const out = [];

for (const line of fill.lines) {
  const isEnglish = /^[A-Za-z0-9 ,.'!…\-]+$/.test(line.jp);
  if (englishOnly !== isEnglish) continue;
  const from = Math.max(0, line.start - 0.25);
  const to = line.end + 0.25;
  const wav = path.join(tmp, `l${line.i}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const base = path.join(tmp, `o${line.i}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', lang, '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', base],
               {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
  const text = (j.transcription || []).map(s => (s.text || '').trim()).join(' ');
  out.push({i: line.i, jp: line.jp, start: line.start, end: line.end, heard: text});
  console.log(`${String(line.i + 1).padStart(3)} ${line.start.toFixed(2).padStart(7)} ${line.end.toFixed(2).padStart(7)}  ${line.jp}\n      → ${text}`);
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'verify.json'), JSON.stringify(out, null, 1));
console.log('→ .zwork/feel-my-soul/verify.json');
