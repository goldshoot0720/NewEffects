#!/usr/bin/env node
// 「Thankful feat.やなぎなぎ」（Sizuk／TVアニメ「笑顔のたえない職場です。」ED）的逐語時間戳。
//
// 做法：整首先用歌詞提示詞跑一次 whisper-cli（large-v3-turbo，DTW token 時間），
// 再把 token 轉成 faster-whisper 格式，餵給 tools/build-fill.py 做逐字對齊。
//
// 輸入： audio/thankful.mp3
// 輸出： assets/ref/egatae/asr-ja.json    {note, words:[{w,s,e}]}
//        .zwork/egatae/cli.json          whisper-cli 的原始輸出
//
// 用法：node tools/probe-thankful.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/egatae');
const AUDIO = path.join(root, 'audio/thankful.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-thankful-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo',
                '-t', '8', '-of', out];
  if (prompt) args.push('--prompt', prompt);
  execFileSync(WCLI, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const j = JSON.parse(fs.readFileSync(out + '.json', 'utf8'));
  const words = [];
  for (const seg of j.transcription || []) {
    for (const t of seg.tokens || []) {
      const w = (t.text || '').trim();
      if (!w || w.startsWith('_')) continue;      // _BEG_ / _TT_* 是標記，不是詞
      const o = t.offsets || {};
      words.push({w, s: +(from + (o.from || 0) / 1000).toFixed(3), e: +(from + (o.to || 0) / 1000).toFixed(3)});
    }
  }
  return {words, raw: j};
}

// 歌詞提示詞：讓 whisper 知道這首歌唱的是什麼，開頭與副歌不容易幻聽。
const PROMPT = fs.readFileSync(path.join(REF, 'lyrics-ja.txt'), 'utf8')
  .replace(/\n+/g, ' ')
  .replace(/[()（）]/g, ' ');

const {words, raw} = run(0, 239.6, PROMPT);
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(root, '.zwork/egatae/cli.json'), JSON.stringify(raw, null, 1));
fs.writeFileSync(path.join(REF, 'asr-ja.json'), JSON.stringify({
  note: 'whisper-cli large-v3-turbo（DTW token）：整首帶歌詞提示詞；逐字時間戳',
  words,
}, null, 1) + '\n');
console.log(`→ assets/ref/egatae/asr-ja.json（${words.length} tokens）`);
console.log(words.slice(0, 30).map(w => `${w.s.toFixed(2)} ${w.w}`).join(' | '));
