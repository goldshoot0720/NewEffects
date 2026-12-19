#!/usr/bin/env node
// 「プレパラレード」的副歌「プ・レ・プレパ ワレテバリバリ」兩處，whisper 兩種提示詞都聽不出來：
// 純日文提示詞時整段幻聽成「ご視聴ありがとうございました」，katakana 提示詞時只剩「ユ ダ ン」。
//
// 這段實際是英文的 和聲「Pure! Pure! Pure! Pure parade!」，改用羅馬字提示詞單獨重跑這兩段，
// 看 whisper 能不能把 Pure / Pure / Pa / Ware-te-ba-ri-ba-ri 認出來。
//
// 輸入： .zwork/purepareedo/source.mp3
// 輸出： .zwork/purepareedo/chorus-multi.json   兩處副歌的視窗 token
//
// 用法：node tools/probe-purepareedo-chorus.mjs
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

const PROMPT = 'Pure! Pure! Pure! Pure parade! Pure Pure Pa Waretebaribari';

// 兩處副歌：開場 13–24 秒、第二段副歌 78–86 秒。
const RANGES = [[13, 24], [78, 86]];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-purepareedo-chorus-'));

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
  console.log(`  ${from}-${to}s（羅馬字提示詞） → ${words.length} tokens`);
  console.log('    ' + words.map(x => `${x.w}@${x.s.toFixed(2)}`).join(' '));
  windows.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'chorus-multi.json'), JSON.stringify(windows, null, 1));
console.log(`→ .zwork/purepareedo/chorus-multi.json（${windows.length} 個視窗）`);
