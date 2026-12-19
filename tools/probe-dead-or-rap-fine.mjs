#!/usr/bin/env node
// 「DEAD or RAP!!!」的精準補測：rap 的字與字之間幾乎沒有停頓，切窗的粗時間軸在
// 幾個換句的地方會對不齊，這裡針對換句點再切小一點的視窗補 token 時間。
//
// 輸入： .zwork/dead-or-rap/source.mp3
// 輸出： .zwork/dead-or-rap/fine-<from>.json   每個視窗的 token（含絕對時間）
//
// 用法：node tools/probe-dead-or-rap-fine.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/dead-or-rap');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

// 換句點、rap 的密集段、還有結尾的吆喝聲
const SEGMENTS = [
  [0, 7], [4, 10], [38, 46], [51, 57], [57, 63], [88, 96], [116, 124], [128, 136],
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-dead-or-rap-fine-'));

for (const [from, to] of SEGMENTS) {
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
  fs.writeFileSync(path.join(WORK, `fine-${from}.json`), JSON.stringify({from, to, words}, null, 1));
  console.log(`  ${from}-${to}s → ${words.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
console.log('→ .zwork/dead-or-rap/fine-*.json');
