#!/usr/bin/env node
// 「明日も」（小鞠知花 / SHISHAMO カバー）は無提示詞の ASR だと
// 「月火水木金 学校へ」の_hook や「ересь…」のように囁きを聞き間違える所がある。
// その帯域だけ切り出して、歌詞を提示詞にしてもう一度聞き直す。
//
// 入力： .zwork/ashitamo/source.mp3
//       assets/ref/makeine/ashitamo-lyrics-ja.txt（歌詞プロンプト）
// 出力： .zwork/ashitamo/focus-multi.json   集中窓の token
//
// 用法：node tools/probe-ashitamo-focus.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/ashitamo');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/makeine/ashitamo-lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

// 無提示詞の ASR が聞き間違えた帯域
const RANGES = [
  [52, 76],    // 5–8 句：月火水木金 働いた／ダメでも…／金曜日が終われば／大丈夫週末は…
  [128, 137],  // 21 句：月火水木金 学校へ（前半）
  [147, 168],  // 25–27 句：昨日のテレビじゃない／月火水木金 学校へ（後半）／渋谷も原宿も
  [191, 207],  // 33–34 句：周りの人は笑うけど／笑いもせず ただ 見せてくれる
  [217, 238],  // 38–40 句：とりあえずまだ 私は折れない／ヒーローに自分重ねて／明日も
  [281, 304],  // 48–51 句：僕は折れない／ヒーローに自分重ねて／仕事も 恋も 勉強も
  [309, 320],  // 54 句：泣くのは別に悪いことじゃない
  [331, 343],  // 58 句：ヒーローに自分重ねて
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-ashitamo-focus-'));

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
  return {words};
}

const windows = [];
for (const [from, to] of RANGES) {
  const {words} = run(from, to);
  console.log(`  ${from}-${to}s（提示詞） → ${words.length} tokens：${words.map(w => w.w).join('')}`);
  windows.push({from, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});
fs.writeFileSync(path.join(WORK, 'focus-multi.json'), JSON.stringify(windows, null, 1));
console.log(`→ .zwork/ashitamo/focus-multi.json（${windows.length} 個視窗）`);
