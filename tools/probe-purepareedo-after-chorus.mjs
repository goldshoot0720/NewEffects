#!/usr/bin/env node
// 確認第二處副歌之後的日文主歌「磨けばまだ 輝く 限界なんて ありえない」到底從哪裡起唱。
//
// 副歌是英文和聲，whisper 對著日文提示詞聽不出來，整段副歌的起訖因此需要另外確認；
// 這裡只截 88–96 秒，用「磨けばまだ 輝く 限界なんて ありえない」當提示詞，
// 看第一個字「磨」落在哪一秒。
//
// 輸入： .zwork/purepareedo/source.mp3
// 輸出： .zwork/purepareedo/after-chorus.json
//
// 用法：node tools/probe-purepareedo-after-chorus.mjs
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

const PROMPT = '磨けばまだ 輝く 限界なんて ありえない 小さくても 誰にも 負けない何かがあるの';
const RANGES = [[87.0, 96.0], [89.0, 97.0], [91.0, 98.0]];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-purepareedo-after-'));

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

const windows = [];
for (const [from, to] of RANGES) {
  const words = run(from, to);
  console.log(`  ${from}-${to}s → ${words.map(x => `${x.w}@${x.s.toFixed(2)}`).join(' ')}`);
  windows.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'after-chorus.json'), JSON.stringify(windows, null, 1));
console.log(`→ .zwork/purepareedo/after-chorus.json（${windows.length} 個視窗）`);
