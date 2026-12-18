#!/usr/bin/env node
// 「Chance! & Revenge!」（安月名莉子／TVアニメ「幼なじみが絶対に負けないラブコメ」OP）の逐語時間戳。
//
// 做法：整首帶歌詞提示詞跑 whisper-cli（large.v3-turbo，DTW token 時間），
// 日文與英文各跑一次（副歌大量英文、日文段落各佔一半），
// 再把 token 轉成 tools/build-chance-revenge-fill.mjs 吃得下的格式。
//
// 輸入： audio/chance-revenge.mp3
// 輸出： .zwork/chance/asr-ja.json   日文模式
//        .zwork/chance/asr-en.json   英文模式
//
// 用法：node tools/probe-chance.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(root, '.zwork/chance');
const AUDIO = path.join(WORK, 'source.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const DURATION = 224.43;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-chance-'));

function run(lang, prompt) {
  const wav = path.join(tmp, `w-${lang}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o-${lang}`);
  const args = ['-m', MODEL, '-f', wav, '-l', lang, '-ojf', '-np', '-dtw', 'large.v3.turbo',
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
      words.push({
        w,
        s: +((o.from || 0) / 1000).toFixed(3),
        e: +((o.to || 0) / 1000).toFixed(3),
      });
    }
  }
  return {words, raw: j};
}

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，副歌的英文口號不容易幻聽。
const PROMPT = fs.readFileSync(path.join(root, 'assets/ref/osamake/lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）「」]/g, ' ');

for (const lang of ['ja', 'en']) {
  const {words, raw} = run(lang, PROMPT);
  fs.writeFileSync(path.join(WORK, `cli-${lang}.json`), JSON.stringify(raw, null, 1));
  fs.writeFileSync(path.join(WORK, `asr-${lang}.json`), JSON.stringify(words.map(w => ({
    start: w.s, end: w.e, text: w.w, words: [w],
  })), null, 1));
  console.log(`→ .zwork/chance/asr-${lang}.json（${words.length} tokens）`);
  console.log(words.slice(0, 30).map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
  console.log();
}

fs.rmSync(tmp, {recursive: true, force: true});
console.log(`音檔長度 ${DURATION.toFixed(2)} 秒`);
