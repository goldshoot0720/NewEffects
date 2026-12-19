#!/usr/bin/env node
// 「微かな密かな確かなミライ」開頭的提示詞視窗。
//
// 整首與 30 秒視窗都不帶提示詞時，開頭第一句「出逢って目覚めた未来 胸を駆け」
// 只認得到一半（出逢ってを目覚めた未来 を丟掉）；帶歌詞提示詞時這一段反而轉得準。
// 這裡單獨跑一段帶提示詞的視窗，結果併進 .zwork/ryugajo/both-multi.json，
// 讓共識對齊多一票時間。
//
// 用法：node tools/probe-ryugajo-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/ryugajo');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/ryugajo/lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-ryugajo-prompt-'));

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

const RANGES = [[8, 30], [12, 42]];
const file = path.join(WORK, 'both-multi.json');
const windows = JSON.parse(fs.readFileSync(file, 'utf8'));
for (const [from, to] of RANGES) {
  const words = run(from, to);
  windows.push({from, to, words});
  console.log(`  ${from}-${to}s（提示詞） → ${words.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
windows.sort((a, b) => a.from - b.from);
fs.writeFileSync(file, JSON.stringify(windows, null, 1));
console.log(`→ .zwork/ryugajo/both-multi.json（${windows.length} 個視窗）`);
