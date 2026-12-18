#!/usr/bin/env node
// 「リルラ リルハ」逐段重測：整首帶歌詞提示詞跑一次會在搖滾副歌解碼成迴圈，
// 這裡改成幾個小視窗，每窗只給該段的歌詞當提示詞，專門補回壞掉的幾句。
//
// 輸入： .zwork/rirura-riruha/source.mp3
// 輸出： .zwork/rirura-riruha/lines-multi.json   每個視窗的 token
//
// 用法：node tools/probe-rirura-riruha-lines.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/rirura-riruha');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

// [起, 訖, 提示詞]　提示詞只用該視窗裡真正唱到的句子。
// 0–14 秒是 MAD 的梗圖開場白，14 秒才進第一段主歌。
const RANGES = [
  [13, 45, '私のお守り お花 マーガレット 小さな 私を やさしさで つつむ 人が 好きな花で'],
  [41, 71, 'とまどいが 訪れる 時に限って 自分を なぜだか 苦しめてる そんな時こそ やさしさ あげたいの'],
  [68, 93, '忘れないで 見つめることを 今できるでしょう 今しかない この時間を あなた次第で'],
  [91, 110, 'REAL LIFE 流れゆく REAL HEART 変わりゆく'],
  [104, 143, '私のお守り お花 マーガレット ひたむきで 可憐な かわいい花 私の支え こころが 強くなる'],
  [139, 167, 'こころが 強くなる 忘れないで 見つめることを 忘れないで 感じることを 今できるでしょう'],
  [164, 197, '今しかない この時間を あなた次第で REAL LIFE 流れゆく REAL HEART 変わりゆく'],
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-rirura-riruha-lines-'));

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
for (const [from, to, prompt] of RANGES) {
  const words = run(from, to, prompt);
  windows.push({from, to, prompt, words});
  console.log(`  ${from}-${to}s → ${words.length} tokens`);
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'lines-multi.json'), JSON.stringify(windows, null, 1));
console.log('→ .zwork/rirura-riruha/lines-multi.json');
for (const win of windows) {
  console.log(`\n[${win.from}-${win.to}] ` + win.words.map(w => `${w.s.toFixed(2)}:${w.w}`).join(' '));
}
