#!/usr/bin/env node
// 「Snow halation」（μ's／蓮ノ空女学院スクールアイドルクラブが歌ってみた）的逐字時間戳。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large.v3-turbo，DTW token 時間），
// 再跑一次不用提示詞的版本，兩份都留給 tools/build-snow-halation-fill.mjs 比對。
//
// 輸入： audio/snow-halation.mp3
// 輸出： assets/ref/hasunosora/asr-snow-halation-prompt.json  帶歌詞提示的 whisper-cli 原始輸出
//        assets/ref/hasunosora/asr-snow-halation-plain.json   純白的 whisper-cli 原始輸出
//
// 用法：node tools/probe-snow-halation.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/snowhalation');
const AUDIO = path.join(WORK, 'source.mp3');
const OUT_DIR = path.join(root, 'assets/ref/hasunosora');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const DURATION = 139.31;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-snow-halation-'));

function run(tag, prompt) {
  const wav = path.join(tmp, `${tag}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, tag);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                '-t', '8', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_') || w.startsWith('[')) continue;
      const o = t.offsets || {};
      words.push({w, s: +((o.from || 0) / 1000).toFixed(3), e: +((o.to || 0) / 1000).toFixed(3)});
    }
  }
  return {raw: j, words};
}

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，副歌重複的地方不容易幻聽。
const PROMPT = fs.readFileSync(path.join(WORK, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const promptRun = run('prompt', PROMPT);
const plainRun = run('plain', null);
fs.rmSync(tmp, {recursive: true, force: true});

fs.mkdirSync(OUT_DIR, {recursive: true});
fs.writeFileSync(path.join(OUT_DIR, 'asr-snow-halation-prompt.json'), JSON.stringify(promptRun.raw, null, 1));
fs.writeFileSync(path.join(OUT_DIR, 'asr-snow-halation-plain.json'), JSON.stringify(plainRun.raw, null, 1));

for (const [name, r] of [['prompt', promptRun], ['plain', plainRun]]) {
  console.log(`→ assets/ref/hasunosora/asr-snow-halation-${name}.json（${r.words.length} tokens）`);
  console.log(r.words.map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
}
console.log(`時長參考 ${DURATION}s`);
