#!/usr/bin/env node
// 「-Star Divine- フィナーレ」（少女☆歌劇 レヴュースタァライト 第10話 劇中歌）的逐語時間戳。
//
// 做法：整首直接跑 whisper-cli 時 DTW 會整段幻聽成「作詞・作曲・編曲 初音ミク」，
// 所以改成切窗跑，每窗只給「這一窗該唱的歌詞」當提示詞
// （large.v3-turbo，DTW token 時間），再把各窗的 token 接回整首的時間軸。
// 每窗提示詞只放窗內的句子，模型才不會把提示詞裡的別句一起唱出來。
//
// 輸入： .zwork/stardivine/source.mp3
//       .zwork/stardivine/lyrics-ja.txt（提示詞與後續對齊用的歌詞）
// 輸出： .zwork/stardivine/cli.json   whisper-cli 各窗的原始輸出
//        .zwork/stardivine/asr.json   詞級時間戳
//
// 用法：node tools/probe-stardivine.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/stardivine');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const lines = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8').split(/\r?\n/).filter(l => l.trim());

// [起, 訖, 這窗該唱的歌詞（1-based 行號）]
const WINDOWS = [
  [10, 28, [1, 2]],
  [26, 40, [3, 4]],
  [36, 50, [5, 6]],
  [48, 58, [7, 8, 9]],
  [57, 68, [10, 11]],
  [78, 92, [12, 13]],
  [90, 104, [14, 15]],
  [102, 118, [16, 17]],
  [114, 127, [18, 19]],
  [122, 134, [20, 21]],
  [128, 140, [22]],
  [158, 176, [23]],
  [174, 188, [24, 25, 26]],
  [186, 198, [27, 28]],
  [194, 204, [29, 30]],
  [200, 210, [31, 32, 33]],
  [206, 218, [34, 35]],
  [212, 224, [36]],
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-stardivine-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'base',
                '-t', '8', '-of', out, '--prompt', prompt];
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

const chunks = [];
const raws = [];
for (const [from, to, idx] of WINDOWS) {
  const prompt = idx.map(n => lines[n - 1]).join(' ').replace(/[()（）]/g, ' ');
  const {words, raw} = run(from, to, prompt);
  raws.push({from, to, lines: idx, raw});
  chunks.push(...words);
  console.log(`窗 ${from}-${to}s：${words.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});

// 重疊區取前一窗的結果，之後的窗只留還沒被講到的部分
const words = [];
for (const w of chunks.sort((a, b) => a.s - b.s)) {
  if (words.length && w.s < words[words.length - 1].e - 0.02) continue;
  words.push(w);
}

fs.writeFileSync(path.join(WORK, 'cli.json'), JSON.stringify(raws, null, 1));
fs.writeFileSync(path.join(WORK, 'asr.json'), JSON.stringify(words.map(w => ({
  start: w.s, end: w.e, text: w.w, words: [w],
})), null, 1));
console.log(`→ .zwork/stardivine/asr.json（${words.length} tokens）`);
console.log(words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
