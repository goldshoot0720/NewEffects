#!/usr/bin/env node
// 逐句核對〈カントリー・ロード covered by 午前二時のねむ〉的時間軸：
// 把每一句的音檔切出來單獨跑 whisper-cli，再跟歌詞比對。
//
// 輸入： .zwork/country-roads/fill.json（句子的時間窗）
//       .zwork/country-roads/source.mp3
// 輸出： .zwork/country-roads/verify.json   每句的辨識文字
//
// 用法：node tools/verify-country-roads.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/country-roads');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const fill = JSON.parse(fs.readFileSync(path.join(WORK, 'fill.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-country-roads-'));
const out = [];

for (const line of fill.lines) {
  const from = Math.max(0, line.start - 0.25);
  const to = line.end + 0.25;
  const wav = path.join(tmp, `l${line.i}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const base = path.join(tmp, `o${line.i}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', base],
               {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
  const text = (j.transcription || []).map(s => (s.text || '').trim()).join(' ');
  out.push({i: line.i, jp: line.jp, start: line.start, end: line.end, heard: text});
  console.log(`${String(line.i + 1).padStart(3)} ${line.start.toFixed(2).padStart(7)} ${line.end.toFixed(2).padStart(7)}  ${line.jp}\n      → ${text}`);
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'verify.json'), JSON.stringify(out, null, 1));
console.log('→ .zwork/country-roads/verify.json');
