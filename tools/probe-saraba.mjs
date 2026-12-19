#!/usr/bin/env node
// 「さらば」（キンモクセイ／長瀬有花カバー）の逐語時間戳を whisper-cli で取り出す。
//
// 曲全体を一巡ずつ書かせると同じ旋律が繰り返す場所で入れ替わるので、
// 冒頭 34 秒だけ歌詞の提示詞付きで（この部分だけ faster-whisper が拾えない）、
// 残り 200 秒超は提示詞無しで書き起こす。DTW の token 時間だけを取り出して、
// 一本の token 列にまとめる。
//
// 入力：
//   audio/saraba.mp3
// 出力：
//   assets/ref/atashinchi/asr-ja.json    {note, words:[{w,s,e}]}
//
// 用法：node tools/probe-saraba.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(root, 'assets/ref/atashinchi');
const AUDIO = path.join(root, 'audio/saraba.mp3');
const MODEL = path.join(os.homedir(), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin');
const WCLI = '/opt/homebrew/bin/whisper-cli';
const FFMPEG = '/opt/homebrew/bin/ffmpeg';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-saraba-'));

function run(from, to, prompt) {
  const wav = path.join(tmp, `w${from}.wav`);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', String(from), '-t', String(to - from),
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav]);
  const out = path.join(tmp, `o${from}`);
  const args = ['-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw', 'large.v3.turbo', '-of', out];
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
  return words;
}

// 序歌（0-34s）只有 faster-whisper 讀不到，給提示詞才聽得出來。
const head = run(0, 34, 'こんにちは ありがとう さよなら また逢いましょう。うってつけの言葉は無いけど。帰ろう帰ろう 帰ろうよ 家まで。');
const tail = run(34, 266, '');
const words = [...head, ...tail].sort((a, b) => a.s - b.s);
fs.rmSync(tmp, {recursive: true, force: true});

fs.writeFileSync(path.join(REF, 'asr-ja.json'), JSON.stringify({
  note: 'whisper-cli large.v3.turbo（DTW token）：前 34 秒帶歌詞提示詞，其後整首；逐字時間戳',
  words,
}, null, 1) + '\n');
console.log(`→ assets/ref/atashinchi/asr-ja.json（${words.length} tokens）`);
