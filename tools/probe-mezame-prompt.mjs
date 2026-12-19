#!/usr/bin/env node
// 「目覚めRETURNER」帶歌詞提示詞的視窗重跑。
//
// 這首歌夾雜大量英文（Succeed／Proceed／Dreaming／Changing／Dancing／Cut IN）
// 與「アー」的語音，沒有提示詞時 whisper 會把這些地方聽成別的詞
// （例如把「Dreaming」聽成「ニミ」），帶上歌詞提示詞就轉得準得多。
//
// 輸入： .zwork/mezame/source.mp3
//        .zwork/mezame/sing-ja.txt（去掉注音的歌詞）
// 輸出： .zwork/mezame/prompt-<from>.json  whisper-cli 的原始輸出
//        .zwork/mezame/asr-prompt-multi.json   逐視窗 token
//
// 用法：node tools/probe-mezame-prompt.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/mezame');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const TOTAL = 252.05;

const PROMPT = fs.readFileSync(path.join(WORK, 'sing-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-mezame-prompt-'));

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
  return {words, raw: j};
}

const CHUNK = 30, STEP = 15;
const all = [];
for (let start = 0; start < TOTAL; start += STEP) {
  const to = Math.min(TOTAL, start + CHUNK);
  const {words, raw} = run(start, to);
  console.log(`  ${start}-${to.toFixed(1)}s（提示詞） → ${words.length} tokens`);
  fs.writeFileSync(path.join(WORK, `prompt-${start}.json`), JSON.stringify(raw, null, 1));
  all.push({from: start, to, words});
}
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(WORK, 'asr-prompt-multi.json'), JSON.stringify(all, null, 1));
console.log(`→ .zwork/mezame/asr-prompt-multi.json（${all.length} 個視窗）`);
