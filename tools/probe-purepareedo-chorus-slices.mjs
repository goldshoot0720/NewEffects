#!/usr/bin/env node
// 「プレパラレード」的兩處副歌是快板的英文和聲「Pure! Pure! Pure! Pure parade!」，
// 用日文歌詞提示詞時 whisper 整段幻聽（普通提示詞→「ご視聴ありがとうございました」、
// katakana 提示詞→「ユ ダ ン」），只有羅馬字提示詞聽得出 "Pure"。
//
// 但整段跑一次時 DTW 仍會把重複的 Pure 擠在一起（23.99 秒一次冒出七個 Pure）。
// 這裡把副歌切成數個重疊視窗各聽一次，讓每個視窗各自對齊自己那段，
// 再依時間合併，得到每個 Pure 的實際位置。
//
// 輸入： .zwork/purepareedo/source.mp3
// 輸出： .zwork/purepareedo/chorus-slices.json   每個 Pure 的時間
//
// 用法：node tools/probe-purepareedo-chorus-slices.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/purepareedo');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const PROMPT = 'Pure! Pure! Pure! Pure parade!';

const RANGES = [[12.5, 17.5], [15.5, 20.5], [18.5, 23.5], [21.0, 24.2],
                [78.5, 83.5], [81.5, 86.5], [84.0, 87.5]];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-purepareedo-slices-'));

function run(from, to) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', out, '--prompt', PROMPT],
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
  return words;
}

const slices = [];
for (const [from, to] of RANGES) {
  const words = run(from, to);
  const pure = words.filter(w => /pure/i.test(w.w));
  console.log(`  ${from}-${to}s → Pure ×${pure.length}: ${pure.map(p => p.s.toFixed(2)).join(', ')}`);
  slices.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'chorus-slices.json'), JSON.stringify(slices, null, 1));
console.log(`→ .zwork/purepareedo/chorus-slices.json（${slices.length} 個視窗）`);
