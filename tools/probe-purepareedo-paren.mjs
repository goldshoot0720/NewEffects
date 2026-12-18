#!/usr/bin/env node
// 確認兩處括號內的英文和聲在這份錄音裡到底唱了沒有：
//
// 1) 41–44 秒：「プラス プラス ダケドマイナス」——一般 ASR 聽成「プラスチック だけど マイナス」，
//    推測是照英文和聲 "Plus! Plus! But minus!" 唱的。
// 2) 108–112 秒：「タエテ タエテ コンキガダイジ」——一般 ASR 從「耐えてよ」直接跳到「アナタから」，
//    推測這段沒有唱。
//
// 兩段都用羅馬字提示詞單獨重跑，看 whisper 聽到什麼。
//
// 輸入： .zwork/purepareedo/source.mp3
// 輸出： .zwork/purepareedo/paren-multi.json
//
// 用法：node tools/probe-purepareedo-paren.mjs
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

const CASES = [
  {from: 40.0, to: 44.5, prompt: 'Plus! Plus! But minus!'},
  {from: 106.5, to: 113.0, prompt: 'Take it easy! Take it easy! Keep your chin up!'},
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-purepareedo-paren-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  execFileSync(WCLI, ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                      'large.v3.turbo', '-t', '8', '-of', out, '--prompt', prompt],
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
for (const c of CASES) {
  const words = run(c.from, c.to, c.prompt);
  console.log(`  ${c.from}-${c.to}s → ${words.map(x => `${x.w}@${x.s.toFixed(2)}`).join(' ')}`);
  windows.push({from: c.from, to: c.to, prompt: c.prompt, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'paren-multi.json'), JSON.stringify(windows, null, 1));
console.log(`→ .zwork/purepareedo/paren-multi.json（${windows.length} 個視窗）`);
